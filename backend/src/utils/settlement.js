function getUserIdString(value) {
  if (!value) return "";
  if (typeof value === "object" && value._id !== undefined && value._id !== null) {
    return value._id.toString();
  }
  return value.toString();
}

function toPaise(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.sign(num) * Math.round((Math.abs(num) + 1e-9) * 100);
}

function roundMoney(amount) {
  return toPaise(amount) / 100;
}

function getExpenseSplits(expense, members) {
  if (Array.isArray(expense.splits) && expense.splits.length) {
    return expense.splits.map((split) => ({
      userId: split.userId,
      amount: roundMoney(Number(split.amount)),
    }));
  }

  if (members.length === 0) {
    return [];
  }

  return generateEqualSplits(expense.amount, members.map((member) => member._id));
}

function generateEqualSplits(amount, userIds) {
  const uniqueIds = [...new Set(userIds.map((id) => getUserIdString(id)).filter(Boolean))].sort();

  if (!uniqueIds.length) {
    throw new Error("At least one participant is required");
  }

  const totalPaise = toPaise(amount);
  if (totalPaise <= 0) {
    throw new Error("Expense amount must be greater than zero");
  }

  const basePaise = Math.floor(totalPaise / uniqueIds.length);
  const remainder = totalPaise % uniqueIds.length;

  return uniqueIds.map((userId, index) => ({
    userId,
    amount: (basePaise + (index < remainder ? 1 : 0)) / 100,
  }));
}

function calculateRawBalances(expenses, members) {
  const balances = new Map(
    members.map((member) => [
      getUserIdString(member._id),
      {
        userId: member._id,
        name: member.name || "Traveler",
        balancePaise: 0,
      },
    ])
  );

  expenses.forEach((expense) => {
    const paidById = getUserIdString(expense.paidBy);
    let payerBalance = balances.get(paidById);

    if (!payerBalance) {
      return;
    }

    const splits = getExpenseSplits(expense, members);
    const expensePaise = toPaise(expense.amount);
    const splitTotalPaise = splits.reduce(
      (total, split) => total + toPaise(split.amount),
      0
    );

    if (expensePaise <= 0 || splitTotalPaise !== expensePaise) {
      return;
    }

    payerBalance.balancePaise += expensePaise;

    splits.forEach((split) => {
      const splitUserId = getUserIdString(split.userId);
      if (!splitUserId) {
        return;
      }
      let memberBalance = balances.get(splitUserId);
      if (!memberBalance) {
        memberBalance = {
          userId: split.userId?._id || split.userId,
          name: split.userId?.name || "Former Member",
          balancePaise: 0,
        };
        balances.set(splitUserId, memberBalance);
      }
      memberBalance.balancePaise -= toPaise(split.amount);
    });
  });

  return new Map(
    [...balances.entries()].map(([id, entry]) => [
      id,
      {
        userId: entry.userId,
        name: entry.name,
        balance: entry.balancePaise / 100,
      },
    ])
  );
}

function applySettlementsToBalances(balances, settlements) {
  settlements.forEach((settlement) => {
    const fromId = getUserIdString(settlement.from);
    const toId = getUserIdString(settlement.to);
    const fromBalance = balances.get(fromId);
    const toBalance = balances.get(toId);
    const settlementPaise = toPaise(settlement.amount);

    if (!fromBalance || !toBalance || settlementPaise <= 0) {
      return;
    }

    fromBalance.balance = (toPaise(fromBalance.balance) + settlementPaise) / 100;
    toBalance.balance = (toPaise(toBalance.balance) - settlementPaise) / 100;
  });
}

function calculateBalance(expenses, members, settlements, userId) {
  const balances = calculateRawBalances(expenses, members);
  applySettlementsToBalances(balances, settlements);
  const userBalance = roundMoney(balances.get(getUserIdString(userId))?.balance || 0);

  return {
    owe: userBalance < 0 ? Math.abs(userBalance) : 0,
    owed: userBalance > 0 ? userBalance : 0,
  };
}

function calculateSettlementPlan(expenses, members, paidSettlements) {
  const balances = calculateRawBalances(expenses, members);
  applySettlementsToBalances(balances, paidSettlements);

  const debtors = [];
  const creditors = [];

  balances.forEach((memberBalance) => {
    const roundedBalance = roundMoney(memberBalance.balance);
    if (roundedBalance < 0) {
      debtors.push({ ...memberBalance, balance: Math.abs(roundedBalance) });
    }
    if (roundedBalance > 0) {
      creditors.push({ ...memberBalance, balance: roundedBalance });
    }
  });

  const settlements = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = roundMoney(Math.min(debtor.balance, creditor.balance));

    if (amount > 0) {
      settlements.push({
        id: `${debtor.userId}-${creditor.userId}`,
        from: { userId: debtor.userId, name: debtor.name },
        to: { userId: creditor.userId, name: creditor.name },
        amount,
      });
    }

    debtor.balance = roundMoney(debtor.balance - amount);
    creditor.balance = roundMoney(creditor.balance - amount);

    if (debtor.balance === 0) debtorIndex += 1;
    if (creditor.balance === 0) creditorIndex += 1;
  }

  return settlements;
}

module.exports = {
  roundMoney,
  generateEqualSplits,
  getExpenseSplits,
  calculateRawBalances,
  applySettlementsToBalances,
  calculateBalance,
  calculateSettlementPlan,
};
