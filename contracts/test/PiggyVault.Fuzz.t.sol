// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {PiggyVault} from "../PiggyVault.sol";
import {PiggyVaultTestBase} from "./PiggyVault.Base.t.sol";

contract PiggyVaultFuzzTest is PiggyVaultTestBase {
    uint256 internal constant MAXAMT = 1e15;

    function testFuzz_SocialDepositAccounting(uint256 a1, uint256 a2, uint256 a3) public {
        a1 = bound(a1, MIN, MAXAMT);
        a2 = bound(a2, MIN, MAXAMT);
        a3 = bound(a3, MIN, MAXAMT);
        uint256 id = _time(alice, SOCIAL, uint64(block.timestamp + 30 days), false);

        _deposit(bob, id, a1);
        _deposit(carol, id, a2);
        _deposit(bob, id, a3);

        uint256 total = a1 + a2 + a3;
        PiggyVault.Piggy memory g = vault.getPiggy(id);
        assertEq(g.saved, total);
        assertEq(g.totalRaised, total);
        assertEq(vault.contributionOf(id, bob), a1 + a3);
        assertEq(vault.contributionOf(id, carol), a2);
        assertEq(vault.contributorCount(id), 2);
        assertEq(usdc.balanceOf(address(vault)), total);
    }

    function testFuzz_TimeWithdrawPaysOwnerExactly(uint256 a1, uint256 a2) public {
        a1 = bound(a1, MIN, MAXAMT);
        a2 = bound(a2, MIN, MAXAMT);
        uint64 u = uint64(block.timestamp + 5 days);
        uint256 id = _time(alice, SOCIAL, u, false);
        _deposit(bob, id, a1);
        _deposit(alice, id, a2);

        vm.warp(u);
        vm.prank(alice);
        vault.withdraw(id);

        assertEq(usdc.balanceOf(alice), a1 + a2);
        assertEq(usdc.balanceOf(bob), 0);
        assertEq(usdc.balanceOf(address(vault)), 0);
        assertEq(_saved(id), 0);
        assertEq(vault.contributionOf(id, bob), a1);
    }

    function testFuzz_GoalUnlockBoundary(uint256 target, uint256 amount) public {
        target = bound(target, MIN, MAXAMT);
        amount = bound(amount, MIN, MAXAMT);
        uint256 id = _goal(alice, PERSONAL, uint128(target), false);
        _deposit(alice, id, amount);
        assertEq(vault.isUnlocked(id), amount >= target);
    }

    function testFuzz_AutoReleaseAnyCallerPaysOwner(address caller, uint256 amount) public {
        vm.assume(caller != address(0) && caller != alice && caller != address(vault));
        amount = bound(amount, MIN, MAXAMT);
        uint64 u = uint64(block.timestamp + 2 days);
        uint256 id = _time(alice, SOCIAL, u, true);
        _deposit(bob, id, amount);
        vm.warp(u);

        vm.prank(caller);
        vault.withdraw(id);

        assertEq(usdc.balanceOf(alice), amount);
        assertEq(usdc.balanceOf(caller), 0);
        assertEq(usdc.balanceOf(address(vault)), 0);
    }

    function testFuzz_AutoReleaseOnDepositPaysFullSaved(uint256 first, uint256 second) public {
        first = bound(first, MIN, MAXAMT);
        second = bound(second, MIN, MAXAMT);
        uint256 target = first + second;
        uint256 id = _goal(alice, SOCIAL, uint128(target), true);
        _deposit(bob, id, first);
        assertEq(usdc.balanceOf(alice), 0);
        _deposit(carol, id, second);
        assertEq(usdc.balanceOf(alice), target);
        assertEq(usdc.balanceOf(address(vault)), 0);
    }

    function testFuzz_EmergencyPaysOwnerAfterCooling(uint256 amount, uint256 extra) public {
        amount = bound(amount, MIN, MAXAMT);
        extra = bound(extra, 0, 20 days);
        uint256 id = _goal(alice, PERSONAL, uint128(MAXAMT * 10), false);
        _deposit(alice, id, amount);
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        skip(1 days + extra);
        vm.prank(alice);
        vault.confirmEmergencyWithdraw(id);
        assertEq(usdc.balanceOf(alice), amount);
        assertEq(usdc.balanceOf(address(vault)), 0);
    }

    function testFuzz_EmergencyBeforeCoolingReverts(uint256 amount, uint256 waited) public {
        amount = bound(amount, MIN, MAXAMT);
        waited = bound(waited, 0, 1 days - 1);
        uint256 id = _goal(alice, PERSONAL, uint128(MAXAMT * 10), false);
        _deposit(alice, id, amount);
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        skip(waited);
        vm.prank(alice);
        vm.expectRevert();
        vault.confirmEmergencyWithdraw(id);
        assertEq(_saved(id), amount);
    }

    function testFuzz_DepositBelowMinReverts(uint256 amount) public {
        amount = bound(amount, 0, MIN - 1);
        uint256 id = _goal(alice, PERSONAL, 10e6, false);
        _fund(alice, 10e6);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(PiggyVault.DepositBelowMinimum.selector, amount, MIN));
        vault.deposit(id, amount);
    }

    function testFuzz_PagingLengthMatchesFormula(uint256 offset, uint256 limit) public {
        for (uint256 i; i < 5; ++i) _goal(alice, PERSONAL, 1e6, false);
        offset = bound(offset, 0, 10);
        limit = bound(limit, 0, 200);
        uint256 expected;
        if (offset < 5) {
            expected = limit > 100 ? 100 : limit;
            if (expected > 5 - offset) expected = 5 - offset;
        }
        uint256[] memory page = vault.piggyIdsOf(alice, offset, limit);
        assertEq(page.length, expected);
        for (uint256 i; i < page.length; ++i) {
            assertEq(page[i], offset + i + 1);
        }
    }
}
