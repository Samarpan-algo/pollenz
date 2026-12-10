package com.pollenz.community;

import static com.pollenz.common.ApiExceptionAssertions.assertApiError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

/** Unit tests for CommunityService with both repositories mocked. */
@ExtendWith(MockitoExtension.class)
class CommunityServiceTest {

	private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");
	private static final long USER_ID = 1L;

	@Mock
	private CommunityRepository communities;

	@Mock
	private MembershipRepository memberships;

	private CommunityService service;

	@BeforeEach
	void setUp() {
		service = new CommunityService(communities, memberships, Clock.fixed(NOW, ZoneOffset.UTC));
	}

	@Test
	void creatorBecomesAdminWithAnEightCharacterInviteCode() {
		when(communities.existsByInviteCode(anyString())).thenReturn(false);
		when(communities.save(any(Community.class))).thenAnswer(inv -> withId(inv.getArgument(0), 10L));

		CommunitySummary summary = service.create(USER_ID, new CreateCommunityRequest(" Hostel A "));

		ArgumentCaptor<Membership> membership = ArgumentCaptor.forClass(Membership.class);
		verify(memberships).save(membership.capture());
		assertThat(membership.getValue().getRole()).isEqualTo(Role.ADMIN);
		assertThat(membership.getValue().getUserId()).isEqualTo(USER_ID);
		assertThat(summary.name()).isEqualTo("Hostel A");
		assertThat(summary.inviteCode()).matches("[A-Z0-9]{8}");
		assertThat(summary.role()).isEqualTo(Role.ADMIN);
	}

	@Test
	void joinNormalizesTheInviteCode() {
		Community community = withId(new Community("Hostel A", "ABCD1234", 99L, NOW), 10L);
		when(communities.findByInviteCode("ABCD1234")).thenReturn(Optional.of(community));
		when(memberships.existsByUserIdAndCommunityId(USER_ID, 10L)).thenReturn(false);

		CommunitySummary summary = service.join(USER_ID, new JoinCommunityRequest(" abcd1234 "));

		assertThat(summary.id()).isEqualTo(10L);
		assertThat(summary.role()).isEqualTo(Role.MEMBER);
	}

	@Test
	void joiningTwiceIsRejected() {
		Community community = withId(new Community("Hostel A", "ABCD1234", 99L, NOW), 10L);
		when(communities.findByInviteCode("ABCD1234")).thenReturn(Optional.of(community));
		when(memberships.existsByUserIdAndCommunityId(USER_ID, 10L)).thenReturn(true);

		assertApiError(() -> service.join(USER_ID, new JoinCommunityRequest("ABCD1234")),
				HttpStatus.CONFLICT, "ALREADY_MEMBER");
		verify(memberships, never()).saveAndFlush(any());
	}

	@Test
	void unknownInviteCodeIsNotFound() {
		when(communities.findByInviteCode("ZZZZ9999")).thenReturn(Optional.empty());

		assertApiError(() -> service.join(USER_ID, new JoinCommunityRequest("ZZZZ9999")),
				HttpStatus.NOT_FOUND, "COMMUNITY_NOT_FOUND");
	}

	@Test
	void nonMemberCannotSeeCommunityDetail() {
		Community community = withId(new Community("Hostel A", "ABCD1234", 99L, NOW), 10L);
		when(communities.findById(10L)).thenReturn(Optional.of(community));
		when(memberships.findByUserIdAndCommunityId(USER_ID, 10L)).thenReturn(Optional.empty());

		assertApiError(() -> service.detail(USER_ID, 10L), HttpStatus.FORBIDDEN, "NOT_A_MEMBER");
	}

	private static Community withId(Community community, long id) {
		ReflectionTestUtils.setField(community, "id", id);
		return community;
	}

}
