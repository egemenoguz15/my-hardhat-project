// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MyToken
/// @notice ERC-20 token whose deployer can mint more supply at any time.
contract MyToken is ERC20 {
    address public immutable admin;

    error OnlyAdmin();

    constructor(uint256 initialSupply) ERC20("MyToken", "MYT") {
        admin = msg.sender;
        _mint(msg.sender, initialSupply);
    }

    function mint(address to, uint256 amount) external {
        require(msg.sender == admin, OnlyAdmin());
        _mint(to, amount);
    }
}
