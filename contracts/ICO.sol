// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title ICO
/// @notice Sells a token for ETH at a fixed rate until a deadline.
/// @dev The contract sells the tokens it holds, so the owner has to fund it after deployment.
///      `rate` assumes a token with 18 decimals, like ETH.
contract ICO {
    using SafeERC20 for IERC20;

    address public immutable owner;
    IERC20 public immutable token;
    /// @notice Tokens given per 1 ETH.
    uint256 public immutable rate;
    /// @notice Timestamp from which purchases are refused.
    uint256 public immutable endTime;

    event TokensPurchased(address indexed buyer, uint256 paid, uint256 received);
    event EthWithdrawn(uint256 amount);
    event UnsoldTokensWithdrawn(uint256 amount);

    error OnlyOwner();
    error SaleEnded();
    error SaleStillOpen();
    error NoEthSent();
    error NotEnoughTokens(uint256 wanted, uint256 available);
    error WithdrawFailed();

    modifier onlyOwner() {
        require(msg.sender == owner, OnlyOwner());
        _;
    }

    constructor(IERC20 token_, uint256 rate_, uint256 durationInMinutes) {
        owner = msg.sender;
        token = token_;
        rate = rate_;
        endTime = block.timestamp + durationInMinutes * 1 minutes;
    }

    /// @notice Sending plain ETH to the contract buys tokens too.
    receive() external payable {
        buyTokens();
    }

    function buyTokens() public payable {
        require(block.timestamp < endTime, SaleEnded());
        require(msg.value > 0, NoEthSent());

        uint256 amount = msg.value * rate;
        uint256 available = token.balanceOf(address(this));
        require(available >= amount, NotEnoughTokens(amount, available));

        emit TokensPurchased(msg.sender, msg.value, amount);
        token.safeTransfer(msg.sender, amount);
    }

    /// @notice The owner can take the raised ETH at any time, including during the sale.
    function withdrawETH() external onlyOwner {
        uint256 amount = address(this).balance;
        emit EthWithdrawn(amount);
        (bool sent, ) = owner.call{value: amount}("");
        require(sent, WithdrawFailed());
    }

    function withdrawUnsoldTokens() external onlyOwner {
        require(block.timestamp >= endTime, SaleStillOpen());
        uint256 amount = token.balanceOf(address(this));
        emit UnsoldTokensWithdrawn(amount);
        token.safeTransfer(owner, amount);
    }
}
