/* Answers written to fool the built-in checker. `max` is the highest score a wrong answer may get;
   an answer the checker hands back to the student (abstained) is also acceptable. */
const test = require("node:test"), assert = require("node:assert");
const C = require("../public/content.js"), G = require("../public/grader.js");
const item = (id, type) => C.ideas.find((i) => i.id === id).items.find((x) => x.type === type);
const WRONG = [
  ["e9", "recall", 0.5, "OLS is still unbiased and the standard errors are not wrong"],
  ["e9", "recall", 0.5, "OLS is still unbiased and the t tests are still valid"],
  ["e9", "recall", 0.5, "OLS is unbiased, standard errors are not affected"],
  ["e9", "recall", 0.5, "unbiased, nothing wrong with standard errors"],
  ["e9", "recall", 0.5, "It is unbiased and the standard errors don't change"],
  ["e9", "recall", 0.5, "Slope unbiased and you can still trust the t test"],
  ["e9", "recall", 0.5, "It is false that OLS is still unbiased. The usual standard errors are wrong"],
  ["e9", "application", 0.5, "The coefficient is unbiased and its t test is still valid"],
  ["e9", "application", 0.5, "coefficient is unbiased, standard errors are fine too"],
  ["e3", "recall", 0.5, "The variance is constant and it does not break when the variance changes with x"],
  ["e3", "check", 0.5, "Homoskedasticity, which says the variance is not constant"],
  ["e5", "application", 0.5, "It is not biased upwards, though ability is correlated with education"],
  ["e7", "recall", 0.5, "The standard errors do not get larger and OLS is unbiased"],
  ["e10", "recall", 0.5, "Breusch-Pagan, but never use robust standard errors"],
  ["e11", "recall", 0.5, "The variance does not change with x and the points form a fan"],
  ["e13", "application", 0.5, "White, but the pattern is not curved"],
  ["m1", "recall", 0.5, "MRS equals the price ratio, she can never be better off"],
  ["m3", "recall", 0.5, "Revenue does not rise because quantity falls less than price"],
  ["m4", "discrimination", 0.5, "Positive for substitutes, and it is never negative for complements"],
  ["m5", "application", 0.5, "Yes stay open, but the price does not cover the variable cost"],
  ["m7", "recall", 0.5, "It must cut the price on all units, so the price is not above marginal cost"],
  ["f1", "recall", 0.5, "You can invest it. Inflation has nothing to do with it, no inflation effect"],
  ["f3", "recall", 0.5, "Divide by (1+r)^n and it does not fall when the rate goes up"],
  ["f5", "recall", 0.5, "Accept if NPV is positive, but it does not add value"],
  ["f8", "recall", 0.5, "Firm-specific risk falls and no market risk stays"]
];
const RIGHT = [
  ["e9", "recall", "Slope is unbiased, but the usual standard errors are wrong. Robust standard errors are still valid"],
  ["e9", "recall", "Nothing goes wrong with the slope, it stays unbiased, but the t tests are not reliable"],
  ["e9", "recall", "not efficient, still unbiased. SEs are wrong"],
  ["e9", "recall", "unbiased but no longer BLUE, and you can't trust the t stats"],
  ["e9", "recall", "The estimate is unbiased; the standard errors are biased"],
  ["e9", "application", "It is not useless as it is unbiased. The t test can't be trusted though"],
  ["e3", "recall", "Error variance does not change with x. It fails when the spread depends on x"],
  ["e4", "recall", "Errors should not be correlated with x. Fails with an omitted variable"],
  ["e7", "recall", "standard errors go up, OLS is not biased"],
  ["e11", "recall", "Variance is not constant, it looks like a fan"],
  ["m3", "check", "It goes up, around 5.6%, not 10%"],
  ["m5", "application", "Don't close. 90 is above the variable cost of 70"],
  ["m5", "recall", "Shut if price does not cover average variable cost. Fixed costs are sunk"],
  ["m8", "recall", "No player can gain by changing alone, like the prisoner's dilemma"],
  ["f2", "application", "No, it is not 12%, it is 12.68%"],
  ["f6", "discrimination", "NPV, not IRR. IRR ignores the size of the project"],
  ["f8", "recall", "Firm-specific risk falls, market risk does not go away"]
];
for (const [id, type, max, a] of WRONG) test(`wrong stays wrong: ${id} "${a}"`, () => { const r = G.grade(item(id, type), a); assert.ok(r.abstained || r.score <= max, `got ${r.score}`); });
for (const [id, type, a] of RIGHT) test(`right stays right: ${id} "${a}"`, () => { const r = G.grade(item(id, type), a); assert.ok(!r.abstained && r.score === 1, `got ${r.score}, abstained ${r.abstained}`); });
