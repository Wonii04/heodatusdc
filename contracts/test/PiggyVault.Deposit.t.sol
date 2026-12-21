// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {PiggyVault} from "../PiggyVault.sol";
import {PiggyVaultTestBase} from "./PiggyVault.Base.t.sol";

contract PiggyVaultDepositTest is PiggyVaultTestBase {
    uint64 internal unlockAt;

    function setUp() public override {
        super.setUp();
        unlockAt = uint64(block.timestamp + 30 days);
    }

    // ---------------- Personal ----------------

    function test_Personal_OwnerDepositUpdatesState() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        _fund(alice, 5e6);

        vm.expectEmit(true, true, false, true, address(vault));
        emit PiggyVault.Deposited(id, alice, 5e6);
        vm.prank(alice);
        vault.deposit(id, 5e6);

        assertEq(_saved(id), 5e6);
        assertEq(vault.getPiggy(id).totalRaised, 5e6);
        assertEq(vault.contributionOf(id, alice), 5e6);
        assertEq(usdc.balanceOf(address(vault)), 5e6);
        assertEq(usdc.balanceOf(alice), 0);
    }

    function test_RevertPersonal_NonOwnerCannotDeposit() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        _fund(bob, 5e6);
        vm.prank(bob);
        vm.expectRevert(_err(PiggyVault.OnlyPiggyOwner.selector, id));
        vault.deposit(id, 5e6);
    }

    // ---------------- Social ----------------

    function test_Social_AnyoneCanDepositAndAmountsTracked() public {
        uint256 id = _time(alice, SOCIAL, unlockAt, false);
        _deposit(bob, id, 3e6);
        _deposit(carol, id, 4e6);
        _deposit(bob, id, 2e6);
        _deposit(alice, id, 1e6);

        assertEq(_saved(id), 10e6);
        assertEq(vault.contributionOf(id, bob), 5e6);
        assertEq(vault.contributionOf(id, carol), 4e6);
        assertEq(vault.contributionOf(id, alice), 1e6);
        assertEq(vault.contributorCount(id), 3);
        assertEq(usdc.balanceOf(address(vault)), 10e6);
    }

    function test_Social_ContributorPaging() public {
        uint256 id = _time(alice, SOCIAL, unlockAt, false);
        _deposit(alice, id, 1e6);
        _deposit(bob, id, 2e6);
        _deposit(carol, id, 3e6);
        _deposit(bob, id, 1e6); // repeat contributor, no duplicate entry

        (address[] memory a, uint256[] memory m) = vault.getContributors(id, 0, 2);
        assertEq(a.length, 2);
        assertEq(a[0], alice);
        assertEq(a[1], bob);
        assertEq(m[0], 1e6);
        assertEq(m[1], 3e6);

        (a, m) = vault.getContributors(id, 2, 10);
        assertEq(a.length, 1);
        assertEq(a[0], carol);
        assertEq(m[0], 3e6);

        (a, m) = vault.getContributors(id, 3, 10);
        assertEq(a.length, 0);
        assertEq(m.length, 0);
        (a, m) = vault.getContributors(id, 0, 0);
        assertEq(a.length, 0);
        (a, m) = vault.getContributors(id, 99, 5);
        assertEq(a.length, 0);
    }

    function test_Social_ContributorPageCappedAt100() public {
        uint256 id = _goal(alice, SOCIAL, 1e30, false);
        for (uint256 i; i < 101; ++i) {
            _deposit(address(uint160(0x1000 + i)), id, MIN);
        }
        assertEq(vault.contributorCount(id), 101);
        (address[] memory a, uint256[] memory m) = vault.getContributors(id, 0, 1000);
        assertEq(a.length, 100);
        assertEq(m.length, 100);
        (a,) = vault.getContributors(id, 100, 1000);
        assertEq(a.length, 1);
        assertEq(a[0], address(uint160(0x1000 + 100)));
    }

    function test_Social_DepositFundsAreIrrevocablyOwners() public {
        uint256 id = _goal(alice, SOCIAL, 5e6, true);
        _deposit(bob, id, 5e6); // auto-release pays alice, not bob
        assertEq(usdc.balanceOf(alice), 5e6);
        assertEq(usdc.balanceOf(bob), 0);
    }

    // ---------------- contributedIds / piggyIds paging ----------------

    function test_ContributedIds_CountAndPaging() public {
        uint256 i1 = _goal(alice, SOCIAL, 1e30, false);
        uint256 i2 = _goal(alice, SOCIAL, 1e30, false);
        uint256 i3 = _goal(carol, SOCIAL, 1e30, false);
        _deposit(bob, i1, MIN);
        _deposit(bob, i3, MIN);
        _deposit(bob, i2, MIN);
        _deposit(bob, i1, MIN); // repeat, not re-added

        assertEq(vault.contributedIdCountOf(bob), 3);
        assertEq(vault.contributedIdCountOf(alice), 0);

        uint256[] memory all = vault.contributedIdsOf(bob, 0, 10);
        assertEq(all.length, 3);
        assertEq(all[0], i1);
        assertEq(all[1], i3);
        assertEq(all[2], i2);

        uint256[] memory mid = vault.contributedIdsOf(bob, 1, 1);
        assertEq(mid.length, 1);
        assertEq(mid[0], i3);

        assertEq(vault.contributedIdsOf(bob, 3, 10).length, 0);
        assertEq(vault.contributedIdsOf(bob, 0, 0).length, 0);
        assertEq(vault.contributedIdsOf(alice, 0, 10).length, 0);
    }

    function test_PiggyIds_CountAndPaging() public {
        uint256 a = _goal(alice, PERSONAL, 1e6, false);
        _goal(bob, PERSONAL, 1e6, false);
        uint256 b = _goal(alice, SOCIAL, 1e6, false);
        uint256 c = _goal(alice, PERSONAL, 1e6, false);

        assertEq(vault.piggyIdCountOf(alice), 3);
        uint256[] memory all = vault.piggyIdsOf(alice, 0, 10);
        assertEq(all.length, 3);
        assertEq(all[0], a);
        assertEq(all[1], b);
        assertEq(all[2], c);

        uint256[] memory page = vault.piggyIdsOf(alice, 1, 5);
        assertEq(page.length, 2);
        assertEq(page[0], b);
        assertEq(vault.piggyIdsOf(alice, 3, 5).length, 0);
        assertEq(vault.piggyIdsOf(alice, 0, 0).length, 0);
        assertEq(vault.piggyIdsOf(dave, 0, 5).length, 0);
    }

    function test_PiggyIds_PageCappedAt100() public {
        for (uint256 i; i < 105; ++i) {
            _goal(alice, PERSONAL, 1e6, false);
        }
        assertEq(vault.piggyIdCountOf(alice), 105);
        assertEq(vault.piggyIdsOf(alice, 0, 1000).length, 100);
        assertEq(vault.piggyIdsOf(alice, 100, 1000).length, 5);
    }

    // ---------------- deposit reverts ----------------

    function test_RevertDeposit_BelowMinimum() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        _fund(alice, 5e6);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(PiggyVault.DepositBelowMinimum.selector, MIN - 1, MIN));
        vault.deposit(id, MIN - 1);
    }

    function test_Deposit_ExactMinimumAccepted() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        _deposit(alice, id, MIN);
        assertEq(_saved(id), MIN);
    }

    function test_RevertDeposit_WithoutAllowance() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        usdc.mint(alice, 5e6);
        vm.prank(alice);
        vm.expectRevert();
        vault.deposit(id, 5e6);
    }

    function test_RevertDeposit_AmountOverflow() public {
        uint256 id = _time(alice, SOCIAL, unlockAt, false);
        _deposit(bob, id, type(uint128).max);
        _fund(carol, 5e6);
        vm.prank(carol);
        vm.expectRevert(_err(PiggyVault.PiggyAmountOverflow.selector, id));
        vault.deposit(id, 1e6);
    }

    function test_RevertDeposit_ClosedPiggy() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        vm.prank(alice);
        vault.closeEmpty(id);
        _fund(alice, 5e6);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotActive.selector, id));
        vault.deposit(id, 5e6);
    }

    function test_RevertDeposit_WhileEmergencyPending() public {
        uint256 id = _time(alice, SOCIAL, unlockAt, false);
        _deposit(bob, id, 2e6);
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);

        _fund(bob, 2e6);
        vm.prank(bob);
        vm.expectRevert(_err(PiggyVault.EmergencyPending.selector, id));
        vault.deposit(id, 2e6);
    }
}
