// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {PiggyVault} from "../PiggyVault.sol";
import {PiggyVaultTestBase} from "./PiggyVault.Base.t.sol";

contract PiggyVaultCreateTest is PiggyVaultTestBase {
    // ---------------- constructor ----------------

    function test_Constructor_SetsImmutables() public view {
        assertEq(address(vault.usdc()), address(usdc));
        assertEq(vault.minDeposit(), MIN);
        assertEq(vault.piggyCount(), 0);
        assertEq(vault.MAX_PAGE_SIZE(), 100);
    }

    function test_Constructor_AcceptsUint128MaxMinDeposit() public {
        PiggyVault v = new PiggyVault(address(usdc), type(uint128).max);
        assertEq(v.minDeposit(), type(uint128).max);
    }

    function test_Constructor_RevertsOnZeroAddress() public {
        vm.expectRevert(PiggyVault.ZeroUSDCAddress.selector);
        new PiggyVault(address(0), MIN);
    }

    function test_Constructor_RevertsOnZeroMinDeposit() public {
        vm.expectRevert(PiggyVault.InvalidMinDeposit.selector);
        new PiggyVault(address(usdc), 0);
    }

    function test_Constructor_RevertsOnMinDepositAboveUint128() public {
        vm.expectRevert(PiggyVault.InvalidMinDeposit.selector);
        new PiggyVault(address(usdc), uint256(type(uint128).max) + 1);
    }

    // ---------------- createPiggy happy ----------------

    function test_CreatePiggy_StoresFieldsAndEmits() public {
        uint64 unlockAt = uint64(block.timestamp + 10 days);
        PiggyVault.CreateParams memory p = _params("Trip", SOCIAL, DUAL, 500e6, unlockAt, 7 days, true);

        vm.expectEmit(true, true, false, true, address(vault));
        emit PiggyVault.PiggyCreated(1, alice, SOCIAL, DUAL, 500e6, unlockAt, 7 days, true, "Trip");
        vm.prank(alice);
        uint256 id = vault.createPiggy(p);

        assertEq(id, 1);
        assertEq(vault.piggyCount(), 1);
        PiggyVault.Piggy memory g = vault.getPiggy(id);
        assertEq(g.owner, alice);
        assertEq(uint8(g.kind), uint8(SOCIAL));
        assertEq(uint8(g.lockMode), uint8(DUAL));
        assertEq(uint8(g.status), uint8(PiggyVault.Status.Active));
        assertTrue(g.autoRelease);
        assertEq(g.unlockAt, unlockAt);
        assertEq(g.coolingPeriod, 7 days);
        assertEq(g.createdAt, block.timestamp);
        assertEq(g.createdBlock, block.number);
        assertEq(g.emergencyRequestedAt, 0);
        assertEq(g.target, 500e6);
        assertEq(g.saved, 0);
        assertEq(g.totalRaised, 0);
        assertEq(g.name, "Trip");
    }

    function test_CreatePiggy_IdsIncreaseAndTrackedPerOwner() public {
        uint256 a = _goal(alice, PERSONAL, 10e6, false);
        uint256 b = _goal(bob, PERSONAL, 10e6, false);
        uint256 c = _goal(alice, SOCIAL, 10e6, false);
        assertEq(a, 1);
        assertEq(b, 2);
        assertEq(c, 3);
        assertEq(vault.piggyCount(), 3);
        assertEq(vault.piggyIdCountOf(alice), 2);
        assertEq(vault.piggyIdCountOf(bob), 1);
    }

    function test_CreatePiggy_GoalModeIgnoresUnlockAt() public {
        uint256 id = _create(alice, PERSONAL, GOAL, 10e6, uint64(block.timestamp + 5 days), false);
        assertEq(vault.getPiggy(id).unlockAt, 0);
    }

    function test_CreatePiggy_TimeModeAllowsZeroTarget() public {
        uint256 id = _time(alice, PERSONAL, uint64(block.timestamp + 1), false);
        assertEq(vault.getPiggy(id).target, 0);
    }

    function test_CreatePiggy_AllValidCoolingPeriods() public {
        uint64[4] memory cps = [uint64(1 days), 3 days, 7 days, 30 days];
        for (uint256 i; i < 4; ++i) {
            PiggyVault.CreateParams memory p = _params("x", PERSONAL, GOAL, 1e6, 0, cps[i], false);
            vm.prank(alice);
            uint256 id = vault.createPiggy(p);
            assertEq(vault.getPiggy(id).coolingPeriod, cps[i]);
        }
    }

    function test_CreatePiggy_NameLengthBoundsAccepted() public {
        PiggyVault.CreateParams memory p = _params(_str(1), PERSONAL, GOAL, 1e6, 0, 1 days, false);
        vm.prank(alice);
        vault.createPiggy(p);
        p = _params(_str(48), PERSONAL, GOAL, 1e6, 0, 1 days, false);
        vm.prank(alice);
        uint256 id = vault.createPiggy(p);
        assertEq(bytes(vault.getPiggy(id).name).length, 48);
    }

    // ---------------- createPiggy reverts ----------------

    function test_RevertCreate_EmptyName() public {
        PiggyVault.CreateParams memory p = _params("", PERSONAL, GOAL, 1e6, 0, 1 days, false);
        vm.expectRevert(_err(PiggyVault.InvalidNameLength.selector, 0));
        vault.createPiggy(p);
    }

    function test_RevertCreate_NameTooLong() public {
        PiggyVault.CreateParams memory p = _params(_str(49), PERSONAL, GOAL, 1e6, 0, 1 days, false);
        vm.expectRevert(_err(PiggyVault.InvalidNameLength.selector, 49));
        vault.createPiggy(p);
    }

    function test_RevertCreate_InvalidCoolingPeriods() public {
        uint64[5] memory bad = [uint64(0), 1 days - 1, 2 days, 1 days + 1, 31 days];
        for (uint256 i; i < bad.length; ++i) {
            PiggyVault.CreateParams memory p = _params("x", PERSONAL, GOAL, 1e6, 0, bad[i], false);
            vm.expectRevert(_err(PiggyVault.InvalidCoolingPeriod.selector, bad[i]));
            vault.createPiggy(p);
        }
    }

    function test_RevertCreate_GoalNeedsTarget() public {
        PiggyVault.CreateParams memory p = _params("x", PERSONAL, GOAL, 0, 0, 1 days, false);
        vm.expectRevert(PiggyVault.TargetRequired.selector);
        vault.createPiggy(p);
    }

    function test_RevertCreate_DualNeedsTarget() public {
        PiggyVault.CreateParams memory p =
            _params("x", PERSONAL, DUAL, 0, uint64(block.timestamp + 1 days), 1 days, false);
        vm.expectRevert(PiggyVault.TargetRequired.selector);
        vault.createPiggy(p);
    }

    function test_RevertCreate_TimeNeedsFutureUnlock() public {
        PiggyVault.CreateParams memory p = _params("x", PERSONAL, TIME, 0, 0, 1 days, false);
        vm.expectRevert(PiggyVault.UnlockTimeMustBeFuture.selector);
        vault.createPiggy(p);
    }

    function test_RevertCreate_TimeUnlockEqualToNowRejected() public {
        PiggyVault.CreateParams memory p = _params("x", PERSONAL, TIME, 0, uint64(block.timestamp), 1 days, false);
        vm.expectRevert(PiggyVault.UnlockTimeMustBeFuture.selector);
        vault.createPiggy(p);
    }

    function test_RevertCreate_DualNeedsFutureUnlock() public {
        PiggyVault.CreateParams memory p = _params("x", PERSONAL, DUAL, 5e6, uint64(block.timestamp), 1 days, false);
        vm.expectRevert(PiggyVault.UnlockTimeMustBeFuture.selector);
        vault.createPiggy(p);
    }

    // ---------------- views on missing piggies ----------------

    function test_RevertViews_PiggyNotFound() public {
        vm.expectRevert(_err(PiggyVault.PiggyNotFound.selector, 0));
        vault.getPiggy(0);
        vm.expectRevert(_err(PiggyVault.PiggyNotFound.selector, 7));
        vault.isUnlocked(7);
        vm.expectRevert(_err(PiggyVault.PiggyNotFound.selector, 7));
        vault.contributionOf(7, alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotFound.selector, 7));
        vault.contributorCount(7);
        vm.expectRevert(_err(PiggyVault.PiggyNotFound.selector, 7));
        vault.getContributors(7, 0, 10);
    }

    function test_RevertDeposit_PiggyNotFound() public {
        _fund(alice, 10e6);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotFound.selector, 1));
        vault.deposit(1, 1e6);
    }
}
