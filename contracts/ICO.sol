// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./MyToken.sol";

contract ICO {
    address public owner;
    MyToken public token;
    uint256 public rate; // how many tokens per 1 ETH
    uint256 public endTime;

    constructor(MyToken _token, uint256 _rate, uint256 _durationInMinutes) {
        owner = msg.sender;
        token = _token;
        rate = _rate;
        endTime = block.timestamp + (_durationInMinutes * 1 minutes);
    }

    receive() external payable {
        buyTokens();
    }

    function buyTokens() public payable {
        require(block.timestamp < endTime, "ICO has ended");
        require(msg.value > 0, "Send ETH to buy tokens");

        uint256 amount = msg.value * rate;
        require(token.balanceOf(address(this)) >= amount, "Not enough tokens in ICO");

        token.transfer(msg.sender, amount);
    }

    function withdrawETH() external {
        require(msg.sender == owner, "Only owner");
        payable(owner).transfer(address(this).balance);
    }

    function withdrawUnsoldTokens() external {
        require(msg.sender == owner, "Only owner");
        require(block.timestamp >= endTime, "ICO not ended yet");

        uint256 unsold = token.balanceOf(address(this));
        token.transfer(owner, unsold);
    }
}
