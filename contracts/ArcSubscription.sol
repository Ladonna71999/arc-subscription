// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcSubscription {
    struct Plan { address creator; string name; string description; uint256 price; uint256 duration; bool active; uint256 subscriberCount; }
    struct Sub { address subscriber; uint256 planId; uint256 expiresAt; bool active; }
    Plan[] public plans;
    Sub[] public subs;
    mapping(address => uint256[]) public myPlans;
    mapping(address => uint256[]) public mySubs;
    mapping(uint256 => mapping(address => uint256)) public planSubId;
    event PlanCreated(uint256 indexed id, address creator, string name, uint256 price);
    event Subscribed(uint256 indexed subId, address subscriber, uint256 planId, uint256 expiresAt);
    event Renewed(uint256 indexed subId, uint256 newExpiry);

    function createPlan(string calldata name, string calldata desc, uint256 price, uint256 durationDays) external {
        require(price > 0 && durationDays > 0, "Invalid");
        uint256 id = plans.length;
        plans.push(Plan(msg.sender, name, desc, price, durationDays * 1 days, true, 0));
        myPlans[msg.sender].push(id);
        emit PlanCreated(id, msg.sender, name, price);
    }
    function subscribe(uint256 planId) external payable {
        Plan storage p = plans[planId];
        require(p.active && msg.value == p.price, "Invalid");
        (bool ok,) = payable(p.creator).call{value: msg.value}("");
        require(ok, "Transfer failed");
        uint256 existing = planSubId[planId][msg.sender];
        if (existing > 0) {
            Sub storage s = subs[existing - 1];
            s.expiresAt = (s.expiresAt > block.timestamp ? s.expiresAt : block.timestamp) + p.duration;
            emit Renewed(existing - 1, s.expiresAt);
        } else {
            uint256 subId = subs.length;
            subs.push(Sub(msg.sender, planId, block.timestamp + p.duration, true));
            mySubs[msg.sender].push(subId);
            planSubId[planId][msg.sender] = subId + 1;
            p.subscriberCount++;
            emit Subscribed(subId, msg.sender, planId, block.timestamp + p.duration);
        }
    }
    function isSubscribed(uint256 planId, address user) external view returns (bool) {
        uint256 idx = planSubId[planId][user];
        if (idx == 0) return false;
        return subs[idx - 1].expiresAt > block.timestamp;
    }
    function getPlan(uint256 id) external view returns (Plan memory) { return plans[id]; }
    function getMySubs(address user) external view returns (Sub[] memory) {
        uint256[] memory ids = mySubs[user];
        Sub[] memory result = new Sub[](ids.length);
        for (uint256 i = 0; i < ids.length; i++) result[i] = subs[ids[i]];
        return result;
    }
    function totalPlans() external view returns (uint256) { return plans.length; }
}
