package com.pollenz.pool;

import static com.pollenz.common.ApiExceptionAssertions.assertApiError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import com.pollenz.community.CommunityRepository;
import com.pollenz.community.CommunityService;
import com.pollenz.user.UserRepository;

/**
 * Unit tests for the authorization and state rules in PoolService. Repositories are mocked, so
 * these cover the decisions the service makes; the real SQL, row locks and constraints are covered
 * by the Testcontainers integration tests.
 */
@ExtendWith(MockitoExtension.class)
class PoolServiceTest {

	private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");
	private static final long COMMUNITY_ID = 5L;
	private static final long POOL_ID = 100L;
	private static final long HOST_ID = 1L;
	private static final long MEMBER_ID = 2L;

	@Mock
	private PoolRepository pools;

	@Mock
	private PoolMemberRepository members;

	@Mock
	private PoolItemRepository items;

	@Mock
	private CommunityRepository communities;

	@Mock
	private CommunityService communityService;

	@Mock
	private UserRepository users;

	@Mock
	private ApplicationEventPublisher events;

	private PoolService service;

	@BeforeEach
	void setUp() {
		service = new PoolService(pools, members, items, communities, communityService, users,
				Clock.fixed(NOW, ZoneOffset.UTC), events);
	}

	@Test
	void onlyTheHostCanLockAPool() {
		Pool pool = openPool(NOW.plus(Duration.ofHours(1)));
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(pool));

		assertApiError(() -> service.lock(MEMBER_ID, POOL_ID), HttpStatus.FORBIDDEN, "NOT_HOST");
		assertThat(pool.getStatus()).isEqualTo(PoolStatus.OPEN);
		verifyNoInteractions(events);
	}

	@Test
	void onlyTheHostCanMarkAMemberPaid() {
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(openPool(NOW.plus(Duration.ofHours(1)))));

		assertApiError(() -> service.markMemberPaid(MEMBER_ID, POOL_ID, 50L), HttpStatus.FORBIDDEN, "NOT_HOST");
		verify(members, never()).findById(any());
	}

	@Test
	void hostCannotMarkPaidAMemberOfAnotherPool() {
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(openPool(NOW.plus(Duration.ofHours(1)))));
		PoolMember otherPoolsMember = withId(new PoolMember(999L, MEMBER_ID), 50L);
		when(members.findById(50L)).thenReturn(Optional.of(otherPoolsMember));

		assertApiError(() -> service.markMemberPaid(HOST_ID, POOL_ID, 50L), HttpStatus.NOT_FOUND,
				"MEMBER_NOT_FOUND");
	}

	@Test
	void memberCannotEditSomeoneElsesItem() {
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(openPool(NOW.plus(Duration.ofHours(1)))));
		PoolMember caller = withId(new PoolMember(POOL_ID, MEMBER_ID), 20L);
		when(members.findByPoolIdAndUserId(POOL_ID, MEMBER_ID)).thenReturn(Optional.of(caller));
		PoolItem hostsItem = new PoolItem(10L, "Milk", 1, 3000);
		when(items.findInPool(POOL_ID, 7L)).thenReturn(Optional.of(hostsItem));

		assertApiError(() -> service.updateItem(MEMBER_ID, POOL_ID, 7L, new ItemRequest("Bread", 1, 4000L)),
				HttpStatus.FORBIDDEN, "NOT_YOUR_ITEM");
		assertThat(hostsItem.getName()).isEqualTo("Milk");
	}

	@Test
	void cannotAddItemsOnceTheClosingTimeHasPassed() {
		// Still OPEN because the expiry job has not run yet, but closes_at is in the past.
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(openPool(NOW.minus(Duration.ofMinutes(1)))));
		when(members.findByPoolIdAndUserId(POOL_ID, MEMBER_ID))
				.thenReturn(Optional.of(withId(new PoolMember(POOL_ID, MEMBER_ID), 20L)));

		assertApiError(() -> service.addItem(MEMBER_ID, POOL_ID, new ItemRequest("Bread", 1, 4000L)),
				HttpStatus.CONFLICT, "POOL_NOT_OPEN");
		verify(items, never()).save(any());
	}

	@Test
	void nonMemberCannotAddItems() {
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(openPool(NOW.plus(Duration.ofHours(1)))));
		when(members.findByPoolIdAndUserId(POOL_ID, MEMBER_ID)).thenReturn(Optional.empty());

		assertApiError(() -> service.addItem(MEMBER_ID, POOL_ID, new ItemRequest("Bread", 1, 4000L)),
				HttpStatus.FORBIDDEN, "NOT_IN_POOL");
	}

	@Test
	void hostCannotLeaveTheirOwnPool() {
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(openPool(NOW.plus(Duration.ofHours(1)))));
		when(members.findByPoolIdAndUserId(POOL_ID, HOST_ID))
				.thenReturn(Optional.of(withId(new PoolMember(POOL_ID, HOST_ID), 10L)));

		assertApiError(() -> service.leave(HOST_ID, POOL_ID), HttpStatus.CONFLICT, "HOST_CANNOT_LEAVE");
		verify(members, never()).delete(any());
	}

	@Test
	void joiningTwiceIsRejected() {
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(openPool(NOW.plus(Duration.ofHours(1)))));
		when(members.existsByPoolIdAndUserId(POOL_ID, MEMBER_ID)).thenReturn(true);

		assertApiError(() -> service.join(MEMBER_ID, POOL_ID), HttpStatus.CONFLICT, "ALREADY_IN_POOL");
		verify(members, never()).saveAndFlush(any());
	}

	@Test
	void unknownPoolIsNotFound() {
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.empty());

		assertApiError(() -> service.join(MEMBER_ID, POOL_ID), HttpStatus.NOT_FOUND, "POOL_NOT_FOUND");
	}

	@Test
	void expiryLocksADuePoolWithTwoMembersAndExpiresOneWithFewer() {
		Pool busy = openPool(NOW.minus(Duration.ofMinutes(1)));
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(busy));
		when(members.countByPoolId(POOL_ID)).thenReturn(2L);
		assertThat(service.expireIfDue(POOL_ID, NOW)).contains(PoolStatus.LOCKED);

		Pool quiet = openPool(NOW.minus(Duration.ofMinutes(1)));
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(quiet));
		when(members.countByPoolId(POOL_ID)).thenReturn(1L);
		assertThat(service.expireIfDue(POOL_ID, NOW)).contains(PoolStatus.EXPIRED);
	}

	@Test
	void expirySkipsAPoolThatIsNotDueYet() {
		Pool pool = openPool(NOW.plus(Duration.ofMinutes(1)));
		when(pools.findByIdForUpdate(POOL_ID)).thenReturn(Optional.of(pool));

		assertThat(service.expireIfDue(POOL_ID, NOW)).isEmpty();
		assertThat(pool.getStatus()).isEqualTo(PoolStatus.OPEN);
	}

	/** An OPEN pool hosted by HOST_ID in COMMUNITY_ID. Community membership checks pass (mock default). */
	private static Pool openPool(Instant closesAt) {
		Pool pool = new Pool(COMMUNITY_ID, HOST_ID, Platform.BLINKIT, "Snacks", 19900, closesAt, "Gate 2",
				NOW.minus(Duration.ofHours(1)));
		ReflectionTestUtils.setField(pool, "id", POOL_ID);
		return pool;
	}

	private static PoolMember withId(PoolMember member, long id) {
		ReflectionTestUtils.setField(member, "id", id);
		return member;
	}

}
