/* Recall Loop demo content.
   Everything here is written for the demo: no professor's slides, no real student data.
   Each rubric point has:
     t     the point itself (shown only after a second attempt or "I don't know")
     s     the slide that supports it
     ask   hint 1: a narrower question, never the point itself
     step  hint 2: the first step
     any   phrases the built-in checker accepts (used when Gemini is not connected)
     not   phrases that contradict the point
     soft  phrases that touch the topic without settling it; these make the checker abstain */
(function (root) {
  const WRONG = "(?:wrong|\\bbias\\w*|invalid|not valid|incorrect|not correct|off\\b|unreliable|not reliable|mislead\\w*|inaccurate|distort\\w*|inconsistent|understat\\w*|overstat\\w*|underestimat\\w*|overestimat\\w*|too small|too large|too low|too high|can(?:'t| ?not) (?:be )?(?:trust\\w*|used?|rel\\w+)|not trust\\w*|break\\w*|fail\\w*|meaningless|untrustworthy|messed up)";
  const re = (s) => new RegExp(s);
  /* Says the usual errors or tests are fine. Robust or corrected errors really are fine, so those are left out. */
  const TESTS = "(?<!robust )(?<!white )(?<!corrected )(?<!hc )(?:standard errors?|[tf] tests?|inference|hypothesis test\\w*|confidence intervals?|p[ -]?values?|significance tests?)";
  const FINE = [
    re(TESTS + " (?:\\w+ ){0,3}?(?:are|is|stay|stays|remain|remains|still) (?:still |also |all |perfectly |completely |totally )*(?:fine|valid|correct|ok|okay|right|unbiased|reliable|accurate|usable|trustworthy|unaffected|unchanged|the same|good|work\\w*|hold\\w*)"),
    re(TESTS + " (?:\\w+ ){0,2}?(?:are|is|do|does|were|would|will)(?: not|n't) (?:be |get |become )?(?:\\w+ )?(?:wrong|affected|biased|misleading|mislead|invalid|incorrect|unreliable|distorted|change\\w*|a problem|break|fail)"),
    re("(?:nothing|not anything) (?:is |goes |gets )?wrong with (?:\\w+ ){0,3}" + TESTS),
    re("no (?:problem|issue|effect|impact|change)s? (?:with|on|in|to) (?:\\w+ ){0,3}" + TESTS),
    re("(?:can|could) still (?:trust|use|rely on) (?:\\w+ ){0,3}" + TESTS),
    /\b(nothing|not anything) (goes|is|gets) wrong(?! with)/
  ];

  const courses = {
    eco: { id: "eco", name: "Econometrics", short: "Econometrics", margin: "Econ", code: "ECO103", color: "#1d3fbb", mid: "2027-02-24", end: "2027-04-28" },
    mic: { id: "mic", name: "Microeconomics II", short: "Micro II", margin: "Micro", code: "ECO202", color: "#0f7c8c", mid: "2027-02-26", end: "2027-04-30" },
    fin: { id: "fin", name: "Financial Management", short: "Finance", margin: "Finance", code: "FIN201", color: "#8a3ffc", mid: "2027-03-01", end: "2027-05-03" },
    bco: { id: "bco", name: "Business Communication", short: "Business", margin: "Business", code: "HUM110", color: "#5f6b85", mid: "", end: "" }
  };

  /* ---------- Lecture 7: all 19 slides ---------- */
  const lecture7 = {
    id: "eco-l7", course: "eco", title: "Lecture 7 Heteroskedasticity", file: "Lecture 7 Heteroskedasticity.pdf", added: "2027-02-09",
    slides: {
      1: { title: "Heteroskedasticity", text: "ECO103 Econometrics, Lecture 7. When the spread of the errors is not constant: what it is, what it breaks, how to find it and how to fix it." },
      2: { title: "Where we are", text: "So far we assumed: a linear model, random sampling, no perfect collinearity, errors unrelated to x, and a constant error variance. Today we drop the last one only." },
      3: { title: "Homoskedasticity", text: "Homoskedasticity means the error variance is the same at every value of x: Var(uᵢ | xᵢ) = σ². The spread of points around the line does not change." },
      4: { title: "Heteroskedasticity", text: "Heteroskedasticity means the error variance changes with x: Var(uᵢ | xᵢ) = σᵢ². Each observation can have its own spread." },
      5: { title: "The picture", text: "Constant spread gives an even band around the line. Changing spread often gives a fan: tight at one end, wide at the other.", figure: "fan" },
      6: { title: "Food spending and income", text: "Low-income households spend most of their money on necessities, so their food spending varies little. High-income households have a choice, so theirs varies a lot. The error variance rises with income." },
      7: { title: "Other places it appears", text: "Large firms have more variable profits than small ones. Averages taken over groups of different size are more precise for the larger groups." },
      8: { title: "Mostly a cross-section problem", text: "Heteroskedasticity is most common in cross-section data, where units differ greatly in size or income." },
      9: { title: "What happens to OLS?", text: "Four questions to ask when the error variance is not constant: is OLS still unbiased? Consistent? Efficient? And are its usual standard errors right?" },
      10: { title: "Unbiasedness survives", text: "The slope equals the true slope plus a weighted sum of the errors. If the errors average zero given x, that sum averages zero, whatever their variances. So OLS stays unbiased." },
      11: { title: "Consistency survives", text: "Consistency also rests on the errors being unrelated to x, not on constant variance. In large samples the OLS slope still settles on the true value." },
      12: { title: "Efficiency is lost", text: "The Gauss-Markov theorem needs constant error variance. Without it OLS is no longer BLUE: another linear unbiased estimator has a smaller variance." },
      13: { title: "The true variance of the slope", text: "With σᵢ² differing by observation, Var(b₁) = Σ(xᵢ − x̄)²σᵢ² ÷ [Σ(xᵢ − x̄)²]². The usual formula puts one σ² in place of all the σᵢ²." },
      14: { title: "The usual standard errors are wrong", text: "The usual OLS standard errors are biased under heteroskedasticity. So t tests, F tests and confidence intervals built on them can mislead, even in large samples." },
      15: { title: "Detecting it: look first", text: "Plot the residuals against the fitted values or x. A fan shape is a warning sign, not proof. Follow it with a formal test.", figure: "resid" },
      16: { title: "The Breusch-Pagan test", text: "Regress the squared OLS residuals on the explanatory variables. If they explain the squared residuals (LM = n × R² is large), reject constant variance." },
      17: { title: "The White test", text: "Like Breusch-Pagan, but the second regression also includes the squares and cross products of the explanatory variables. It can catch non-linear patterns, and it uses up more degrees of freedom." },
      18: { title: "Fix 1: robust standard errors", text: "Keep the OLS coefficients and replace the usual standard errors with heteroskedasticity-robust (White, or HC) ones. The coefficients do not change. You do not need to know the form of the variance." },
      19: { title: "Fix 2: weighted least squares", text: "Use WLS when the form of the variance is known. If Var(uᵢ) = σ²xᵢ, divide the whole equation by √xᵢ. Then Var(uᵢ/√xᵢ) = σ², which is constant, and OLS on the new equation is efficient." }
    }
  };

  /* ---------- Earlier sources: only the slides that questions cite ---------- */
  const src = (id, course, title, added, slides) => ({ id, course, title, file: title + ".pdf", added, slides });
  const sources = [
    src("eco-l1", "eco", "Lecture 1 What a regression is", "2027-01-04", {
      8: { title: "The error term", text: "The error term u collects every factor other than x that affects y. We never observe it." },
      9: { title: "Error and residual", text: "The residual is what we can compute: actual y minus the fitted y from our estimated line. It is our stand-in for the unseen error." } }),
    src("eco-l2", "eco", "Lecture 2 Ordinary least squares", "2027-01-07", {
      5: { title: "What OLS minimises", text: "OLS chooses the line that makes the sum of the squared residuals as small as possible." },
      6: { title: "Why squares?", text: "Plain residuals cancel: positive and negative ones add to zero even for a bad line. Squaring stops them cancelling and penalises large misses more." } }),
    src("eco-l3", "eco", "Lecture 3 The classical assumptions", "2027-01-14", {
      6: { title: "Zero conditional mean", text: "E(u | x) = 0: the errors average zero at every x, so they are unrelated to x. This is the assumption that makes OLS unbiased." },
      7: { title: "When it fails", text: "It fails when a left-out variable is correlated with x, when y also causes x, or when x is measured with error." },
      9: { title: "Homoskedasticity", text: "Homoskedasticity: the variance of the errors is constant, the same at every value of x." } }),
    src("eco-l4", "eco", "Lecture 4 Omitted variables", "2027-01-21", {
      7: { title: "Direction of the bias", text: "The bias has the sign of (effect of the omitted variable on y) times (its correlation with x). Positive times positive gives an upward bias." },
      8: { title: "Wages and education", text: "Leave out ability and education gets credit for it: ability raises wages and goes with more education, so the education coefficient is too high." } }),
    src("eco-l5", "eco", "Lecture 5 Testing a coefficient", "2027-01-28", {
      11: { title: "Reading a p-value", text: "The p-value is the chance of a test statistic at least as extreme as ours if the null hypothesis is true." },
      12: { title: "What it is not", text: "The p-value is not the probability that the null hypothesis is true, and it says nothing about how large the effect is." } }),
    src("eco-l6", "eco", "Lecture 6 Multicollinearity", "2027-02-02", {
      5: { title: "What it does", text: "When regressors are highly correlated, the standard errors of their coefficients become large. OLS stays unbiased." },
      9: { title: "Variance inflation factor", text: "VIF = 1 ÷ (1 − R²), where R² comes from regressing that variable on the other regressors. It is how many times larger the coefficient's variance is than with no correlation. Above 10 is a common warning level." } }),
    src("mic-l1", "mic", "Unit 1 Consumer choice", "2027-01-04", {
      12: { title: "The best affordable bundle", text: "At an interior best choice, the marginal rate of substitution equals the price ratio. If they differ, the consumer can move spending from one good to the other and be better off." } }),
    src("mic-l2", "mic", "Unit 2 Income and substitution effects", "2027-01-07", {
      4: { title: "Substitution effect", text: "When a price rises, the good is dearer relative to others, so buyers switch towards the others." },
      5: { title: "Income effect", text: "A higher price also lowers what the same money can buy. Real income falls, and demand changes because of that." } }),
    src("mic-l3", "mic", "Unit 3 Elasticity", "2027-01-13", {
      8: { title: "Elasticity and revenue", text: "When demand is inelastic (between 0 and −1), a price rise cuts quantity by a smaller percentage, so revenue rises. When demand is elastic, revenue falls." },
      9: { title: "Working it out", text: "Revenue is price times quantity. Multiply the two changes: with a 20% rise and an elasticity of −0.5, revenue changes by 1.20 × 0.90 = 1.08, a rise of 8%." },
      13: { title: "Cross-price elasticity", text: "Positive cross-price elasticity means substitutes: when one gets dearer, people buy more of the other. Negative means complements." } }),
    src("mic-l4", "mic", "Unit 4 Costs and the shutdown rule", "2027-01-20", {
      10: { title: "Short-run shutdown rule", text: "In the short run, keep producing as long as price covers average variable cost. Fixed costs must be paid either way." },
      11: { title: "Why it makes sense", text: "Any amount earned above variable cost goes towards the fixed cost, so the loss is smaller than the loss from shutting down." } }),
    src("mic-l5", "mic", "Unit 5 Competition and monopoly", "2027-01-27", {
      6: { title: "Competitive firm", text: "A price-taking firm produces where price equals marginal cost, because each extra unit sells at the market price." },
      14: { title: "Monopoly", text: "A monopolist's marginal revenue is below price, because selling one more unit means cutting the price on all units. It produces where marginal revenue equals marginal cost, and charges more than marginal cost." } }),
    src("mic-l6", "mic", "Unit 6 Nash equilibrium", "2027-02-03", {
      7: { title: "Nash equilibrium", text: "A pair of choices is a Nash equilibrium when neither player can gain by changing their own choice alone." },
      9: { title: "It need not be the best outcome", text: "In the prisoner's dilemma both players would do better by cooperating, yet the only Nash equilibrium is for both to defect." } }),
    src("fin-l1", "fin", "Session 1 Time value of money", "2027-01-04", {
      5: { title: "Money now or money later", text: "Money you have today can be invested and earn a return, so it is worth more than the same amount later." },
      6: { title: "Two more reasons", text: "Inflation lowers what money buys later, and a future payment carries the risk of not arriving." } }),
    src("fin-l2", "fin", "Session 2 Compounding", "2027-01-08", {
      9: { title: "Effective annual rate", text: "Compounding more often than once a year makes the effective annual rate higher than the stated rate." },
      10: { title: "Example", text: "12% a year compounded monthly is 1% a month: 1.01¹² − 1 = 12.68% a year." } }),
    src("fin-l3", "fin", "Session 3 Present value", "2027-01-12", {
      6: { title: "Present value", text: "Divide the future amount by (1 + r)ⁿ, where r is the yearly rate and n the number of years." },
      7: { title: "Rate and present value", text: "A higher discount rate makes the present value smaller. So does a longer wait." },
      12: { title: "Perpetuity", text: "The present value of a fixed payment forever is the payment divided by the rate: PV = C ÷ r." } }),
    src("fin-l4", "fin", "Session 5 Net present value", "2027-01-19", {
      7: { title: "Net present value", text: "NPV is the present value of the future cash flows minus the cost today." },
      8: { title: "The rule", text: "Accept a project when its NPV is positive, because it adds that much value to the firm." } }),
    src("fin-l5", "fin", "Session 7 IRR and its limits", "2027-01-29", {
      11: { title: "When IRR and NPV disagree", text: "IRR is a percentage and ignores the size of the project. When you can pick only one of two projects, choose the one with the higher NPV." } }),
    src("fin-l6", "fin", "Session 9 Risk and return", "2027-02-05", {
      6: { title: "Beta", text: "Beta measures how strongly a share moves with the market, which is its systematic risk." },
      7: { title: "CAPM", text: "Required return = risk-free rate + beta × (market return − risk-free rate)." },
      12: { title: "What diversification does", text: "Spreading money over many shares removes most firm-specific risk." },
      13: { title: "What it cannot do", text: "Market-wide risk, such as a recession or a rate rise, stays however many shares you hold." } }),
    lecture7
  ];

  /* ---------- Ideas and questions ---------- */
  const ideas = [
    /* Econometrics, before Lecture 7 */
    { id: "e1", source: "eco-l1", rank: 1, slides: "8 to 9", text: "The error term holds everything else that affects y; the residual is our estimate of it.",
      items: [{ type: "recall", q: "What does the error term u stand for, and how is a residual different from it?",
        full: "u is all the other factors that affect y and we never observe it. The residual is actual y minus fitted y, which we can calculate.", part: "It is all the other factors that affect y.",
        rubric: [
          { t: "u holds the factors other than x that affect y, and we never observe it.", s: 8, ask: "Which influences on y does u collect?", step: "Think of everything that moves y apart from x.", any: [/other (factor|thing|variable|influence)/, /everything else/, /(unobserved|unseen|left out|omitted|not in the model)/, /factors? (other than|not)/], soft: [/error/] },
          { t: "The residual is actual y minus fitted y, something we can compute.", s: 9, ask: "Which of the two can you calculate from your data, and how?", step: "Start from the gap between a point and the fitted line.", any: [/(actual|observed|real)[^.]{0,30}(minus|less|-|and)[^.]{0,20}(fitted|predicted|estimated)/, /(difference|gap)[^.]{0,40}(fitted|predicted|line)/, /residual[^.]{0,40}(calculat|comput|estimate|observ|see)/, /y ?- ?y ?hat/], soft: [/residual/] }] }] },
    { id: "e2", source: "eco-l2", rank: 1, slides: "5 to 6", text: "OLS picks the line with the smallest sum of squared residuals; squaring stops misses cancelling out.",
      items: [{ type: "recall", q: "What does OLS minimise, and why does it square the residuals instead of just adding them up?",
        full: "It minimises the sum of squared residuals. Without squaring, positive and negative residuals would cancel out.", part: "It minimises the sum of squared residuals.",
        rubric: [
          { t: "OLS minimises the sum of the squared residuals.", s: 5, ask: "What total is made as small as possible?", step: "It is a sum, taken over every point's miss.", any: [/(sum|total)[^.]{0,20}squar/, /squared? (residual|error|distance|deviation)s?/, /\bs?ssr\b|\brss\b/, /least squares/], soft: [/minimi/] },
          { t: "Plain residuals cancel, positives against negatives, so even a bad line could add up to zero.", s: 6, ask: "What happens if you add one point 5 above the line to one 5 below it?", step: "+5 and −5. Add them.", any: [/cancel/, /(add|sum)[^.]{0,20}(to )?(zero|0)/, /(positive|negative)[^.]{0,40}(negative|positive)/, /offset/, /penali[sz]/, /(large|big)[^.]{0,25}(more|weight|punish)/], soft: [/sign/] }] }] },
    { id: "e3", source: "eco-l3", rank: 1, slides: "9", text: "Homoskedasticity: the errors have the same variance at every value of x.",
      items: [
        { type: "recall", q: "What does the homoskedasticity assumption say about the errors, and what would break it?",
          full: "The error variance is constant for all x. It breaks if the spread of the errors changes as x changes.", part: "The error variance is constant.",
          rubric: [
            { t: "The variance of the errors is constant.", s: 9, ask: "Which feature of the errors stays the same?", step: "It is about their spread, not their average.", any: [/(constant|same|equal|fixed|uniform)[^.]{0,30}(varian|spread)/, /(varian|spread)[^.]{0,40}(constant|same|equal|fixed)/, /(varian|spread)[^.]{0,20}(not|n't) change/], soft: [/varian|spread/] },
            { t: "It breaks when that variance changes with x.", s: 9, ask: "What would the points look like if the assumption failed?", step: "Compare the spread at small x and large x.", any: [/(varian|spread|scatter)[^.]{0,40}(chang|depend|grow|ris|increas|differ|var(y|ies))/, /heteroskedas/, /fan/], not: [/(not|n't|never) (break|fail)/], soft: [/chang/] }] },
        { type: "check", q: "Which classical regression assumption fails when the error variance depends on x, and what does that assumption say?",
          full: "Homoskedasticity fails. It says the error variance is constant at every x.", part: "Homoskedasticity.",
          rubric: [
            { t: "Homoskedasticity is the assumption that fails.", s: 9, ask: "", any: [/homoskedas/, /constant (error )?variance assumption/, /assumption of (a )?constant (error )?variance/], not: [/homoskedas\w*[^.]{0,15}(holds|is fine|still true)/], soft: [] },
            { t: "It says the errors have the same variance at every value of x.", s: 9, ask: "", any: [/(constant|same|equal|fixed|uniform)[^.]{0,30}(varian|spread)/, /(varian|spread)[^.]{0,40}(constant|same|equal|fixed)/, /(varian|spread)[^.]{0,20}(not|n't) (change|depend)/], soft: [] }] }] },
    { id: "e4", source: "eco-l3", rank: 2, slides: "6 to 7", text: "OLS is unbiased only if the errors are unrelated to x: E(u | x) = 0.",
      items: [{ type: "recall", q: "Which assumption does OLS need in order to be unbiased? Give one way it can fail.",
        full: "The errors must have zero mean given x, so they are unrelated to x. It fails if an omitted variable is correlated with x.", part: "Zero conditional mean of the errors.",
        rubric: [
          { t: "The errors average zero given x, E(u | x) = 0, so they are unrelated to x (exogeneity).", s: 6, ask: "What must be true about the errors and x taken together?", step: "Write the average of u at a given x.", any: [/e ?\(? ?u ?\|? ?x ?\)? ?= ?(0|zero)/, /zero (conditional )?mean/, /(conditional )?mean[^.]{0,30}(zero|0)/, /exogen/, /(error|u\b)[^.]{0,40}(uncorrelated|unrelated|independent|not (be )?(correlated|related|linked)|no correlation|average zero)/], soft: [/unbias/, /error/] },
          { t: "It fails with an omitted variable correlated with x, with reverse causality, or with x measured with error.", s: 7, ask: "What if something you left out moves together with x?", step: "Think of ability in a regression of wages on education.", any: [/omit/, /left[- ]out/, /leav\w+ out/, /miss\w*[^.]{0,20}(variable|factor)/, /reverse caus/, /simultane/, /measure\w* (with )?error/, /endogen/, /causes? x/, /confound/], soft: [/correlat/] }] }] },
    { id: "e5", source: "eco-l4", rank: 1, slides: "7 to 8", text: "The sign of omitted variable bias is the omitted effect on y times its correlation with x.",
      items: [{ type: "application", q: "You leave ability out of a regression of wages on education. Ability raises wages and goes with more education. Which way is the education coefficient biased, and why?",
        full: "Upwards. Education picks up the effect of ability, since ability raises wages and is positively correlated with education.", part: "It is biased upwards.",
        rubric: [
          { t: "Upwards: the education coefficient is too high.", s: 7, ask: "Does education look more useful or less useful than it really is?", step: "Positive effect times positive correlation.", any: [/upward|\bup\b/, /too (high|large|big)/, /overstat|overestimat|inflat|exaggerat/, /positive(ly)? bias|bias\w*[^.]{0,20}positive/, /higher than/], not: [/downward|too (low|small)|underestimat|understat/], soft: [/bias/] },
          { t: "Education gets credit for ability, which raises wages and is positively correlated with education.", s: 8, ask: "Whose effect ends up inside the education coefficient?", step: "Ability moves with education, so the regression cannot tell them apart.", any: [/(pick|captur|absorb|credit|includ|tak|carr|contain)\w*[^.]{0,40}abilit/, /abilit\w*[^.]{0,60}(correlat|goes with|related|more educat|positive)/, /positive[^.]{0,30}(times|x|and|\*)[^.]{0,15}positive/, /both positive/], soft: [/abilit/] }] }] },
    { id: "e6", source: "eco-l5", rank: 1, slides: "11 to 12", text: "A p-value is the chance of a result at least this extreme if the null is true.",
      items: [{ type: "recall", q: "A slope has a p-value of 0.03. What does the 0.03 mean, and what does it not mean?",
        full: "If the null were true there would be a 3% chance of a test statistic at least this extreme. It is not the probability that the null is true.", part: "If the null is true, there is a 3% chance of a result this extreme.",
        rubric: [
          { t: "If the null is true, there is a 3% chance of a test statistic at least this extreme.", s: 11, ask: "3% chance of what, and assuming what?", step: "Begin with: if the true slope were zero...", any: [/if[^.]{0,40}(null|slope|coefficient|effect|h0)[^.]{0,80}(extreme|large|big|this|chance|probab)/, /(extreme|large)[^.]{0,60}(null|h0)/, /(chance|probab)[^.]{0,80}(given|if|when|under|assuming)[^.]{0,30}(null|h0|no effect|zero)/], soft: [/3 ?%|0\.03|null|significan/] },
          { t: "It is not the probability that the null is true, and it does not measure the size of the effect.", s: 12, ask: "Is there a 3% chance that the null is true?", step: "The p-value starts by assuming the null.", any: [/(not|n't|isn't|never)[^.]{0,50}(probab|chance)[^.]{0,40}(null|h0|hypothesis|slope is zero)/, /(not|n't)[^.]{0,50}(size|magnitude|how (large|big|important))/, /not mean[^.]{0,60}(null|true|false|zero|97)/], soft: [/not/] }] }] },
    { id: "e7", source: "eco-l6", rank: 1, slides: "5", text: "Multicollinearity makes standard errors large but does not bias OLS.",
      items: [{ type: "recall", q: "Two of your regressors are highly correlated. What happens to the standard errors of their coefficients, and is OLS still unbiased?",
        full: "The standard errors get large, but OLS is still unbiased.", part: "The standard errors get bigger.",
        rubric: [
          { t: "The standard errors of those coefficients become large.", s: 5, ask: "Do the estimates get more precise or less precise?", step: "The data can hardly tell the two variables apart.", any: [/standard errors?[^.]{0,40}(large|big|high|increas|ris|inflat|go up|grow|wid)/, /(large|big|high|inflat|wid)\w*[^.]{0,15}standard errors?/, /(less|not|im)[ -]?precise/, /varianc\w*[^.]{0,25}(inflat|increas|large|ris|high)/], not: [/standard errors?[^.]{0,30}(small|fall|decreas|shrink|go down)/], soft: [/standard error|significan/] },
          { t: "OLS is still unbiased.", s: 5, ask: "Are the coefficients still right on average?", step: "Which assumption gives unbiasedness? Has it been broken?", any: [/unbias/, /not bias/, /no bias/, /right on average/, /^yes\b/, /\byes\b/], not: [/(not|no longer|isn't) (\w+ ){0,1}unbiased/, /(ols|estimate\w*|coefficients?) (is|are|becomes?) biased/], soft: [/bias/] }] }] },
    { id: "e8", source: "eco-l6", rank: 2, slides: "9", text: "VIF = 1 ÷ (1 − R²) shows how many times collinearity inflates a coefficient's variance.",
      items: [{ type: "application", q: "Regressing one explanatory variable on the others gives an R² of 0.9. What is its VIF, and what does that tell you?", numeric: { expr: "1/(1-0.9)", value: 10 },
        full: "VIF is 1/(1-0.9) = 10. The variance of that coefficient is 10 times what it would be with no correlation, so multicollinearity is serious.", part: "The VIF is 10.",
        rubric: [
          { t: "VIF = 1 ÷ (1 − 0.9) = 10.", s: 9, ask: "Put R² = 0.9 into the VIF formula. What do you get?", step: "1 − 0.9 = 0.1. Now divide 1 by it.", any: [/\b10\b/, /\bten\b/], soft: [/vif/] },
          { t: "That coefficient's variance is about 10 times larger than with no correlation: serious multicollinearity.", s: 9, ask: "What exactly is ten times larger?", step: "The V in VIF is the thing being inflated.", any: [/varianc\w*[^.]{0,50}(10|ten|times|inflat|larger|higher|bigger)/, /(serious|high|severe|strong|problem)\w*[^.]{0,25}(collinear|correlat)/, /collinear\w*[^.]{0,25}(serious|high|severe|strong|problem)/, /inflat\w*[^.]{0,30}varianc/, /standard errors?[^.]{0,30}(large|inflat|big|high)/], soft: [/collinear|correlat/] }] }] },

    /* Econometrics, Lecture 7: six suggested ideas */
    { id: "e9", source: "eco-l7", rank: 1, slides: "9 to 14", text: "Under heteroskedasticity OLS stays unbiased but is no longer efficient, and the usual standard errors are wrong.",
      items: [
        { type: "recall", q: "Error variance in your regression grows with income. What still holds for the OLS slope estimate, and what goes wrong?",
          full: "The slope is still unbiased, though not efficient. The usual standard errors are wrong, so t tests can mislead.", part: "Still unbiased, just less efficient.",
          rubric: [
            { t: "The slope is still unbiased and consistent, though no longer the most efficient estimate (not BLUE).", s: 10, ask: "On average, across many samples, does the slope still hit the true value?", step: "Unbiasedness needs the errors to average zero given x. Does their spread matter for that?",
              any: [/unbias/, /\bconsistent/, /(right|correct|accurate|true|ok|okay|fine)[^.]{0,20} on average/, /no bias/, /not bias/],
              not: [/\b(not|no longer|isn't|never|stops being|loses?) (\w+ ){0,2}(unbiased|consistent)/, /(slope|estimates?|estimator|ols|coefficients?|betas?) (\w+ ){0,3}(is|are|becomes?|gets|will be) (now |also )?biased/, /\bbiased (ols )?(slope|estimates?|coefficients?)/], soft: [/efficien|\bblue\b/] },
            { t: "The usual standard errors are wrong, so t tests, F tests and confidence intervals can mislead.", s: 14, ask: "What happens to the usual standard errors, and so to your t tests?", step: "The usual formula uses one σ² for everybody. Is that still true here?",
              any: [re("standard errors?[^.]{0,60}" + WRONG), re(WRONG + "[^.]{0,20} standard errors?"), re("\\b[tf] tests?[^.]{0,50}" + WRONG), re("(?:inference|hypothesis test\\w*|confidence intervals?|p[ -]?values?|significance)[^.]{0,50}" + WRONG), re(WRONG + "[^.]{0,20} (?:inference|[tf] tests?|confidence intervals?|p[ -]?values?|hypothesis tests?)")],
              not: FINE, soft: [/standard error/, /\b[tf] tests?/, /inference/, /confidence interval/] }] },
        { type: "application", q: "Your food-spending regression has errors that spread out as income rises. A friend says, \"Then the coefficient is useless.\" What is right and what is wrong in that?",
          full: "The coefficient is still unbiased, so it is not useless. But the reported standard errors are wrong, so the t test cannot be trusted.", part: "The coefficient is still unbiased, so it is fine.",
          rubric: [
            { t: "The coefficient itself is still unbiased, so it is not useless.", s: 10, ask: "Is the coefficient itself off on average?", step: "Uneven spread is not the same as errors that lean one way.", any: [/unbias/, /\bconsistent/, /not bias/, /no bias/, /(right|correct) on average/, /coefficient[^.]{0,30}(still|is) (\w+ )?(fine|valid|usable|ok|right|correct|useful)/], not: [/\b(not|no longer) (\w+ ){0,1}unbiased/, /coefficients? (is|are|becomes?) biased/], soft: [/useless/] },
            { t: "The usual standard errors are wrong, so its t test and confidence interval cannot be trusted.", s: 14, ask: "Which number printed next to the coefficient should you doubt?", step: "Look at what the t statistic is divided by.", any: [re("standard errors?[^.]{0,60}" + WRONG), re(WRONG + "[^.]{0,20} standard errors?"), re("\\b[tf] tests?[^.]{0,50}" + WRONG), re("(?:inference|hypothesis test\\w*|confidence intervals?|p[ -]?values?|significance)[^.]{0,50}" + WRONG), re(WRONG + "[^.]{0,20} (?:inference|[tf] tests?|confidence intervals?|p[ -]?values?)")], not: FINE, soft: [/standard error/, /\bt tests?/] }] }] },
    { id: "e10", source: "eco-l7", rank: 2, slides: "15 to 19", text: "Detect it with Breusch-Pagan or White; fix it with robust standard errors, or WLS when the variance form is known.",
      items: [
        { type: "recall", q: "How would you test for heteroskedasticity, and what would you do if you found it?",
          full: "Use the Breusch-Pagan or White test. If it is there, use robust standard errors, or WLS if the form of the variance is known.", part: "Run a Breusch-Pagan test.",
          rubric: [
            { t: "Test with Breusch-Pagan or White.", s: 16, ask: "Name one formal test that uses the squared residuals.", step: "One is named after two people, the other after a colour.", any: [/breus\w*|pagan|\bbp\b/, /white('s)? ?(test)?(?! ?(standard|robust|se))/, /(squared residuals?)[^.]{0,40}(regress|on)/, /goldfeld|glejser|park test/], soft: [/residual plot|plot/] },
            { t: "Fix with heteroskedasticity-robust standard errors, or WLS when the form of the variance is known.", s: 18, ask: "What can you change without touching the coefficients?", step: "Keep the slope. Replace the part that is wrong.", any: [/robust/, /\bwls\b|weighted least/, /\bgls\b|generali[sz]ed least/, /white('s)? (standard|corrected|se)/, /\bhc[0-3]?\b/, /transform/, /divid\w*[^.]{0,30}(root|sqrt|√)/], soft: [/standard error|\blog/] }] },
        { type: "application", q: "Residual spread in your food-spending regression rises with income. Name one test you would run and one fix you would use.",
          full: "Run the White test, then report robust standard errors.", part: "Run a White test.",
          rubric: [
            { t: "Run the Breusch-Pagan or the White test.", s: 17, ask: "Which test would confirm what the residual plot suggests?", step: "Both candidates start by squaring the residuals.", any: [/breus\w*|pagan|\bbp\b/, /white('s)? ?(test)?(?! ?(standard|robust|se))/, /goldfeld|glejser|park test/], soft: [/plot|test/] },
            { t: "Use robust standard errors, or WLS if you know how the variance depends on income.", s: 18, ask: "How do you get standard errors you can trust?", step: "One fix keeps OLS and only changes the standard errors.", any: [/robust/, /\bwls\b|weighted least/, /\bgls\b|generali[sz]ed least/, /white('s)? (standard|corrected|se)/, /divid\w*[^.]{0,30}(root|sqrt|√)/], soft: [/standard error|\blog/] }] }] },
    { id: "e11", source: "eco-l7", rank: 3, slides: "3 to 5", text: "Heteroskedasticity means the spread of the errors changes with x, often seen as a fan shape.",
      items: [
        { type: "recall", q: "In your own words, what is heteroskedasticity, and what does it look like on a scatter plot?",
          full: "The variance of the errors changes with x. The points form a fan, tight at one end and wide at the other.", part: "The error variance is not constant.",
          rubric: [
            { t: "The error variance changes with x instead of staying constant.", s: 4, ask: "What about the errors is no longer the same everywhere?", step: "Compare it with homoskedasticity on slide 3.", any: [/(varian|spread)[^.]{0,40}(chang|not constant|n't constant|depend|differ|grow|ris|increas|var(y|ies)|not the same|uneven|unequal)/, /(non[- ]?constant|unequal|changing|different|uneven)[^.]{0,15}(varian|spread)/], not: [/(varian|spread)[^.]{0,30}\b(does|do|did|will)(n't| not) (chang|depend|differ|grow|ris|increas|vary)/], soft: [/varian|spread/] },
            { t: "The points often form a fan: tight at one end, wide at the other.", s: 5, ask: "What shape do the points make around the line?", step: "Picture tight points at low income and scattered ones at high income.", any: [/fan|cone|funnel|megaphone|trumpet|triang/, /(tight|narrow|close)[^.]{0,50}(wide|spread|scatter)/, /(spread|scatter|widen|fan)\w*[^.]{0,25}(out|more|wider|as)/], soft: [/shape|scatter/] }] },
        { type: "application", q: "In a sample of 500 firms, profits of small firms sit close to the regression line and profits of large firms are scattered. What is this called, and which assumption has gone?",
          full: "It is heteroskedasticity. The constant error variance assumption, homoskedasticity, fails.", part: "This is heteroskedasticity.",
          rubric: [
            { t: "It is heteroskedasticity.", s: 4, ask: "What is the name for a spread that changes with firm size?", step: "The prefix means different.", any: [/heteroskedas/], soft: [/varian/] },
            { t: "The assumption of constant error variance (homoskedasticity) fails.", s: 3, ask: "What did we assume about the spread before today?", step: "It is the last item on slide 2.", any: [/homoskedas/, /constant[^.]{0,20}varian/, /(same|equal)[^.]{0,20}varian/, /varian[^.]{0,30}(constant|same|equal)/], soft: [/assum/] }] }] },
    { id: "e12", source: "eco-l7", rank: 4, slides: "6 to 8", text: "It is common in cross-section data, because units with more room to choose vary more.",
      items: [
        { type: "recall", q: "Why does the error variance often rise with income in a food-spending regression, and in what kind of data is this most common?",
          full: "Poor households spend mostly on necessities so they vary little, while rich ones have a choice so they vary more. It is most common in cross-section data.", part: "Rich households have more choice, so their spending varies more.",
          rubric: [
            { t: "Low-income households spend on necessities and vary little; high-income households have a choice and vary a lot.", s: 6, ask: "Who has more freedom in how much to spend on food?", step: "Compare a family that can only afford basics with one that can eat out.", any: [/(rich|high|wealth|more income|more money)[^.]{0,60}(choice|choose|var|differ|freedom|option|spread|discretion)/, /(poor|low)[^.]{0,60}(necessit|little|basic|same|less var|similar|need)/, /discretion/], soft: [/income/] },
            { t: "Cross-section data, where units differ greatly in size or income.", s: 8, ask: "Many units at one time, or one unit over time?", step: "Think of a survey of households in a single year.", any: [/cross[- ]?section/], not: [/not (in )?cross/], soft: [/survey|time series|panel/] }] },
        { type: "application", q: "Give one example, other than food spending, where you would expect heteroskedasticity, and say what drives the spread.",
          full: "Firm profits: large firms have more variable profits than small ones, so the spread rises with firm size.", part: "Firm profits.",
          rubric: [
            { t: "A sensible example, such as profits across firms of different size or averages over groups of different size.", s: 7, ask: "Think of units that differ hugely in size.", step: "Firms, cities, schools and states all work.", any: [/firm|compan|profit|sales|wage|salar|cit(y|ies)|state|school|house price|stock|saving|travel|holiday|average|rent|revenue|export/], soft: [/example/] },
            { t: "The spread grows with the size of the unit, or shrinks as groups get larger.", s: 7, ask: "What makes some units vary more than others?", step: "Finish this sentence: the bigger the unit...", any: [/(size|large|big|small|rich|older|experience|income|educat)\w*[^.]{0,60}(var|spread|scatter|precis|differ|volat|range)/, /(varian|spread|volatil)\w*[^.]{0,40}(ris|grow|increas|size|larg|with)/], soft: [/var/] }] }] },
    { id: "e13", source: "eco-l7", rank: 5, slides: "16 to 17", text: "Breusch-Pagan regresses squared residuals on the x variables; White adds their squares and cross products.",
      items: [
        { type: "discrimination", q: "How does the White test differ from the Breusch-Pagan test?",
          full: "Breusch-Pagan regresses squared residuals on the regressors. White also adds their squares and cross products, so it catches non-linear patterns.", part: "White also includes squares and cross products of the regressors.",
          rubric: [
            { t: "White adds the squares and cross products of the regressors to the second regression.", s: 17, ask: "What extra terms does White put in the second regression?", step: "Take x₁ and x₂. What else can you build from them?", any: [/(squares?|squared|quadratic)[^.]{0,40}(cross|interact|product|term|regressor|explanatory|x)/, /cross[- ]?product|interaction/, /non[- ]?linear/], soft: [/squared residual|extra|more terms/] },
            { t: "Breusch-Pagan uses only the regressors themselves, so White can catch non-linear patterns but uses more degrees of freedom.", s: 16, ask: "What does Breusch-Pagan use on its right-hand side, and what does it miss?", step: "Breusch-Pagan can only see a straight-line link.", any: [/(breus\w*|pagan|\bbp\b)[^.]{0,80}(only|just|regressor|explanatory|linear|x|independent|variables)/, /degrees? of freedom/, /non[- ]?linear/, /linear (form|pattern|link|relation)/], soft: [/breus|pagan|\bbp\b/] }] },
        { type: "application", q: "You suspect the error variance is high at both low and high values of x, and low in the middle. Breusch-Pagan or White, and why?",
          full: "White, because the pattern is non-linear and White includes squared terms.", part: "The White test.",
          rubric: [
            { t: "White.", s: 17, ask: "Which test can see a U shape?", step: "A straight line cannot describe a U.", any: [/white/], not: [/not white|breus\w*[^.]{0,20}(better|instead)/], soft: [] },
            { t: "The pattern is non-linear, and White includes the squared terms.", s: 17, ask: "What does it have that lets it bend?", step: "Which terms make a curve?", any: [/non[- ]?linear|curv|u[- ]shape/, /squar|quadratic/], soft: [/pattern/] }] }] },
    { id: "e14", source: "eco-l7", rank: 6, slides: "19", text: "If Var(uᵢ) = σ²xᵢ, dividing the equation by √xᵢ makes the error variance constant.",
      items: [
        { type: "application", q: "Suppose Var(uᵢ) = σ²xᵢ. What do you divide the equation by, and what is the variance of the new error?",
          full: "Divide by the square root of x. The new error variance is sigma squared, which is constant.", part: "Divide by the square root of x.",
          rubric: [
            { t: "Divide the whole equation by √xᵢ.", s: 19, ask: "Variance scales with the square of what you divide by. So what should you divide by?", step: "You want to cancel xᵢ inside the variance.", any: [/(square )?root (of )?x/, /sqrt ?\(? ?x/, /√ ?x/, /x ?\^ ?\(? ?(0\.5|1\/2)/, /root x/], not: [/divid\w* by x\b/], soft: [/divid|weight/] },
            { t: "The new error has variance σ², which is constant.", s: 19, ask: "Work out Var(uᵢ/√xᵢ). What is left?", step: "σ²xᵢ divided by xᵢ.", any: [/(sigma|σ) ?(\^ ?2|²|squared?|2)/, /constant/, /homoskedas/], soft: [/varian/] }] },
        { type: "recall", q: "When would you choose WLS over robust standard errors, and what does WLS do to the noisy observations?",
          full: "When the form of the variance is known. WLS gives noisy observations less weight.", part: "When you know the form of the variance.",
          rubric: [
            { t: "When the form of the variance is known.", s: 19, ask: "What must you know before you can choose weights?", step: "Weights come from the variance.", any: [/(know|known)[^.]{0,40}(form|varian|function|structure|weight|pattern)/, /(form|varian|structure)\w*[^.]{0,40}(known|know)/], soft: [/know/] },
            { t: "It gives high-variance observations less weight.", s: 19, ask: "Should a noisy point count more or less?", step: "Dividing by a larger number shrinks it.", any: [/(less|lower|small\w*|down)[- ]?(weight|importan|influence|count)/, /weight\w*[^.]{0,30}(less|lower|down|small)/, /count\w* less/, /divid/], soft: [/weight/] }] }] },

    /* Microeconomics II */
    { id: "m1", source: "mic-l1", rank: 1, slides: "12", text: "At the best affordable bundle, the marginal rate of substitution equals the price ratio.",
      items: [{ type: "recall", q: "At a consumer's best affordable bundle, what equals what, and why can the two not differ?",
        full: "The MRS equals the price ratio. If not, she could shift spending between the goods and be better off.", part: "MRS equals the price ratio.",
        rubric: [
          { t: "The marginal rate of substitution equals the price ratio.", s: 12, ask: "Which slope meets which slope at the best point?", step: "One belongs to the indifference curve, the other to the budget line.", any: [/(mrs|marginal rate of substitution)[^.]{0,40}(price|px|p1)/, /(price ratio|relative price)[^.]{0,40}(mrs|marginal rate)/, /tangen/, /marginal utilit\w* per rupee/], soft: [/mrs|price|slope/] },
          { t: "If they differ, she can move spending from one good to the other and be better off.", s: 12, ask: "If they were different, what could she do?", step: "She values one more unit more than it costs. What next?", any: [/better off/, /(shift|move|switch|swap|trade|realloc|re-?spend)/, /(higher|more|increase\w*|gain) (utility|satisf)/], soft: [/differ/] }] }] },
    { id: "m2", source: "mic-l2", rank: 1, slides: "4 to 5", text: "A price change works through two effects: substitution and income.",
      items: [{ type: "recall", q: "Petrol gets dearer. Split the change in demand into its two effects, and say what each one captures.",
        full: "The substitution effect: petrol is relatively dearer so people switch to other things. The income effect: real income falls, so they can buy less.", part: "The substitution effect, where people switch to other options because petrol is relatively dearer.",
        rubric: [
          { t: "Substitution effect: petrol is dearer relative to other goods, so buyers switch.", s: 4, ask: "What do people do when one good becomes dearer than its alternatives?", step: "Think of the metro.", any: [/substitut/, /switch[^.]{0,40}(other|altern|metro|bus)/], soft: [/relative/] },
          { t: "Income effect: the same money buys less, so real income falls.", s: 5, ask: "What happens to what her salary can buy?", step: "Same salary, higher prices.", any: [/income effect/, /real income/, /purchasing power/, /(afford|buy) less/], soft: [/income|poorer/] }] }] },
    { id: "m3", source: "mic-l3", rank: 1, slides: "8 to 9", text: "When demand is inelastic, a higher price raises revenue.",
      items: [
        { type: "recall", q: "Demand is inelastic and the price goes up. What happens to revenue, and why?",
          full: "Revenue rises because quantity falls by a smaller percentage than the price rises.", part: "Revenue rises.",
          rubric: [
            { t: "Revenue rises.", s: 8, ask: "Which change is bigger, price or quantity?", step: "Revenue is price times quantity.", any: [/(revenue|it)[^.]{0,20}(ris|increas|go(es)? up|higher|grow)/, /(ris|increas|higher|more)\w*[^.]{0,15}revenue/], not: [/revenue[^.]{0,20}(fall|decreas|drop|go(es)? down)/], soft: [/revenue/] },
            { t: "Quantity falls by a smaller percentage than price rises.", s: 8, ask: "By how much does quantity react?", step: "Inelastic means between 0 and −1.", any: [/quantit\w*[^.]{0,60}(less|small|little|not (by )?much|only)/, /demand[^.]{0,40}(less|small|little|hardly|barely)/, /(less|smaller)[^.]{0,20}(than|percent|proportion)/], soft: [/quantit/] }] },
        { type: "check", q: "Demand for metro cards has a price elasticity of −0.4. The fare rises 10%. Does fare revenue rise or fall, and roughly by how much?", numeric: { expr: "1.10*(1-0.4*0.10)-1", value: 0.056 },
          full: "It rises by about 5.6%, since quantity falls only about 4%.", part: "It rises.",
          rubric: [
            { t: "Revenue rises, because demand is inelastic.", s: 8, ask: "", any: [/(ris|increas|go(es)? up|higher|grow|gain|\bup\b)/], not: [/revenue[^.]{0,15}(fall|decreas|drop|go(es)? down)|^(it )?(falls|decreases|drops)/], soft: [] },
            { t: "By about 5.6%: 1.10 × 0.96 = 1.056.", s: 9, ask: "", any: [/\b5\.[5-9]\d*/, /\b6(\.0)? ?(%|per ?cent)/, /1\.05[5-9]\d*/, /(about|around|roughly|nearly|almost) 6\b/], soft: [/\b4 ?%|\b5 ?%/] }] }] },
    { id: "m4", source: "mic-l3", rank: 2, slides: "13", text: "Cross-price elasticity is positive for substitutes and negative for complements.",
      items: [{ type: "discrimination", q: "How does the sign of cross-price elasticity separate substitutes from complements?",
        full: "It is positive for substitutes and negative for complements.", part: "It is positive for substitutes.",
        rubric: [
          { t: "Positive for substitutes: when one gets dearer, people buy more of the other.", s: 13, ask: "Tea gets dearer. What happens to coffee?", step: "Both changes go the same way.", any: [/positive[^.]{0,30}substitut/, /substitut\w*[^.]{0,40}(positive|\+|more of the other)/], not: [/substitut\w* (is|are|have|has) (a )?negative/], soft: [/substitut/] },
          { t: "Negative for complements.", s: 13, ask: "Printers get dearer. What happens to ink?", step: "The changes go opposite ways.", any: [/negative[^.]{0,30}complement/, /complement\w*[^.]{0,40}(negative|-|less of the other)/], soft: [/complement/] }] }] },
    { id: "m5", source: "mic-l4", rank: 1, slides: "10 to 11", text: "In the short run, stay open as long as price covers average variable cost.",
      items: [
        { type: "application", q: "A dhaba sells a plate for Rs 90. Its average variable cost is Rs 70 and its average total cost is Rs 100. Should it stay open in the short run, and why?",
          full: "Yes, stay open. The price covers average variable cost, so it pays part of the fixed cost.", part: "Yes, it should stay open.",
          rubric: [
            { t: "Yes, stay open in the short run.", s: 10, ask: "Which cost should the price be compared with in the short run?", step: "The rent is due either way.", any: [/\byes\b/, /(stay|remain|keep|be) (\w+ )?open/, /\b(continue|carry on|keep (going|operating|producing|selling|running|open))\b/, /(not|n't) (shut|close)/], not: [/^no\b(?!t)/, /should (shut|close)/, /(shut|close) down (now|immediately)/, /^(shut|close)/, /so (shut|close)/], soft: [/open|shut|close/] },
            { t: "Rs 90 is above the average variable cost of Rs 70, so each plate pays Rs 20 towards the fixed cost.", s: 11, ask: "What do the extra Rs 20 a plate pay for?", step: "90 − 70 = 20. Where does it go?", any: [/(price|90|it)[^.]{0,50}(cover|above|more than|greater|exceed|higher|>)[^.]{0,30}(variable|avc|70)/, /(cover|pay|contribut|recover)\w*[^.]{0,40}(fixed|variable)/, /(variable|avc)[^.]{0,30}(cover|below|less than|lower)/, /\b20\b/, /loss\w*[^.]{0,30}(smaller|less|lower)/], soft: [/fixed|variable|avc/] }] },
        { type: "recall", q: "What is the short-run shutdown rule, and why do fixed costs not matter for it?",
          full: "Shut down only if price is below average variable cost. Fixed costs are paid either way.", part: "Shut down if price is below average variable cost.",
          rubric: [
            { t: "Shut down only when price falls below average variable cost.", s: 10, ask: "Below which cost should it stop?", step: "Think of the costs that vanish when it closes.", any: [/(below|less than|under|not cover|doesn't cover|lower than|<)[^.]{0,30}(variable|avc)/, /(cover|above|at least|more than)\w*[^.]{0,30}(variable|avc)/], soft: [/variable|avc/] },
            { t: "Fixed costs must be paid whether it opens or not.", s: 10, ask: "Does closing for a month make the rent go away?", step: "Compare the rent bill open and closed.", any: [/fixed[^.]{0,60}(either way|anyway|regardless|whether|both|sunk|no matter|still|even if)/, /sunk/, /(either way|anyway|regardless)/], soft: [/fixed/] }] }] },
    { id: "m6", source: "mic-l5", rank: 1, slides: "6", text: "A competitive firm produces where price equals marginal cost.",
      items: [{ type: "recall", q: "Where does a price-taking firm set output, and why not one unit more?",
        full: "Where price equals marginal cost. One more unit would cost more than the price it earns.", part: "Where price equals marginal cost.",
        rubric: [
          { t: "Where price equals marginal cost.", s: 6, ask: "Price is matched with which cost?", step: "Look at the cost of the last unit.", any: [/(price|p|mr|marginal revenue)[^.]{0,15}(=|equal)[^.]{0,12}(mc|marginal cost)/, /(mc|marginal cost)[^.]{0,15}(=|equal)[^.]{0,12}(price|p\b|mr)/], soft: [/marginal/] },
          { t: "Beyond that, the extra unit costs more than the price it brings in.", s: 6, ask: "What would the next unit cost compared with its price?", step: "Marginal cost is rising.", any: [/cost\w*[^.]{0,30}(more|exceed|higher|above|greater)/, /(loss|lose|less profit|profit (falls|drops|goes down))/, /mc ?> ?p/], soft: [/extra|next/] }] }] },
    { id: "m7", source: "mic-l5", rank: 2, slides: "14", text: "A monopolist's marginal revenue is below price, so it charges more than marginal cost.",
      items: [{ type: "recall", q: "Why is a monopolist's marginal revenue below its price, and what does that do to the price it charges?",
        full: "To sell one more unit it must cut the price on all units. So it charges a price above marginal cost.", part: "Because it must lower the price on all units to sell one more.",
        rubric: [
          { t: "To sell one more unit it must cut the price on every unit.", s: 14, ask: "What must it do to sell one more?", step: "It faces the whole demand curve.", any: [/(cut|lower|reduc|drop)\w*[^.]{0,30}price[^.]{0,40}(all|every|each|other|previous|earlier)/, /(all|every)[^.]{0,20}units?[^.]{0,30}(lower|cheap|cut)/, /downward[- ]sloping/], soft: [/demand|lower/] },
          { t: "It charges a price above marginal cost.", s: 14, ask: "Is the price equal to marginal cost here?", step: "MR = MC, and price is above MR.", any: [/price[^.]{0,30}(above|more than|higher|greater|exceed|>)[^.]{0,20}(mc|marginal|cost|competi)/, /(above|more than|higher than)[^.]{0,15}(mc|marginal cost)/, /p ?> ?mc/, /higher price/], soft: [/price/] }] }] },
    { id: "m8", source: "mic-l6", rank: 1, slides: "7 to 9", text: "In a Nash equilibrium nobody gains by changing their own choice alone, even if both could do better together.",
      items: [
        { type: "application", q: "Two tea stalls each pick a high or a low price. What makes a pair of prices a Nash equilibrium, and must it be the best outcome for both?",
          full: "Neither stall can gain by changing its own price alone. No, both might earn more if they both kept prices high.", part: "Neither stall can gain by changing its price alone.",
          rubric: [
            { t: "Neither stall can gain by changing its own price alone.", s: 7, ask: "Take one stall's price as given. Would the other want to move?", step: "Check one stall at a time.", any: [/(neither|no one|nobody|no (player|stall)|none)[^.]{0,60}(gain|better|benefit|profit|improve|incentive|want|reason|best)/, /best (response|reply|choice|you can do|it can do|they can do)/, /no (incentive|reason)/, /(can't|cannot|won't)[^.]{0,30}(gain|do better|improve|benefit)/], soft: [/chang|deviat/] },
            { t: "No. Both could be better off with another pair, as in the prisoner's dilemma.", s: 9, ask: "Could both earn more if they agreed on a price?", step: "Compare both low with both high.", any: [/\bno\b(?! (one|body|player|stall|incentive|reason))/, /not (necessarily|always|have to|need)/, /need not/, /(both|they)[^.]{0,40}(could|might|would|can)[^.]{0,30}(better|more|higher)/, /prisoner/], not: [/yes[^.]{0,20}best/, /(is|always)( always)? the best (result|outcome)/], soft: [/best outcome/] }] },
        { type: "recall", q: "Define a Nash equilibrium, then name a game where it leaves both players worse off than they could be.",
          full: "It is where nobody can gain by changing their own choice alone. The prisoner's dilemma is an example.", part: "It is where nobody can gain by changing their own choice alone.",
          rubric: [
            { t: "Nobody can gain by changing their own choice alone.", s: 7, ask: "What would each player regret?", step: "Hold the other player's choice fixed.", any: [/(neither|no one|nobody|no player|none)[^.]{0,60}(gain|better|benefit|improve|incentive|want|reason)/, /best (response|reply)/, /no (incentive|reason)/], soft: [/chang|deviat/] },
            { t: "The prisoner's dilemma.", s: 9, ask: "Two suspects, two rooms. Which game?", step: "Slide 9 has it.", any: [/prisoner/, /price war/, /arms race/], soft: [/game/] }] }] },

    /* Financial Management */
    { id: "f1", source: "fin-l1", rank: 1, slides: "5 to 6", text: "Money today is worth more than the same money later, because it can earn a return.",
      items: [{ type: "recall", q: "Why is Rs 100 today worth more than Rs 100 next year? Give the main reason and one more.",
        full: "You can invest it and earn a return. Also inflation lowers what it can buy.", part: "You can invest it and earn interest.",
        rubric: [
          { t: "Money in hand can be invested to earn a return.", s: 5, ask: "What could you do with the Rs 100 during the year?", step: "Think of a fixed deposit.", any: [/invest/, /(earn|get|gain)[^.]{0,20}(interest|return)/, /interest/, /deposit/], soft: [/return/] },
          { t: "Inflation lowers what it buys later, and a future payment may not arrive.", s: 6, ask: "What happens to prices by next year?", step: "Or ask: is next year's payment certain?", any: [/inflation/, /purchasing power/, /price\w* (ris|increas|go up)/, /risk|uncertain|default|may not/], not: [/inflation[^.]{0,20}(nothing to do|no effect|irrelevant|not matter|n't matter)/], soft: [/later/] }] }] },
    { id: "f2", source: "fin-l2", rank: 1, slides: "9 to 10", text: "Compounding more often makes the effective annual rate higher than the stated rate.",
      items: [{ type: "application", q: "A card charges 12% a year, compounded monthly. Is the effective annual rate 12%? Work it out.", numeric: { expr: "(1+0.12/12)**12-1", value: 0.126825 },
        full: "No, it is higher: 1.01^12 - 1 = 12.68%.", part: "No, it is higher than 12%.",
        rubric: [
          { t: "No, it is higher than 12%.", s: 9, ask: "Interest is charged on interest. Which way does that push the rate?", step: "Think about month two.", any: [/\bno\b/, /(higher|more|above|greater)[^.]{0,12}(than )?12/, /higher|greater/, /12\.[67]/], not: [/^yes\b/], soft: [/compound/] },
          { t: "1.01¹² − 1 = 12.68%.", s: 10, ask: "What is the monthly rate, and what do you do with it twelve times?", step: "Monthly rate is 1%.", any: [/12\.[67]\d*/, /1\.126\d*/, /1\.01 ?(\^|\*\*) ?12/], soft: [/1 ?%|1\.01/] }] }] },
    { id: "f3", source: "fin-l3", rank: 1, slides: "6 to 7", text: "Present value: divide the future amount by (1 + r)ⁿ. A higher rate makes it smaller.",
      items: [
        { type: "recall", q: "How do you turn a future amount into a present value, and what happens to it when the rate goes up?",
          full: "Divide it by (1+r)^n. A higher rate makes the present value fall.", part: "Divide by (1+r)^n.",
          rubric: [
            { t: "Divide the future amount by (1 + r)ⁿ.", s: 6, ask: "Which factor undoes n years of growth?", step: "Growth multiplies by it. So you do the opposite.", any: [/divid|discount/, /\/ ?\(? ?1 ?\+ ?r/], soft: [/\(1 ?\+ ?r/] },
            { t: "A higher rate makes the present value smaller.", s: 7, ask: "A bigger number below the line does what?", step: "Try 5% and 10% on Rs 100.", any: [/(fall|decreas|drop|lower|small|less|go(es)? down|reduc|shrink)/], not: [/value (\w+ )?(ris|increas|go(es)? up)/], soft: [] }] },
        { type: "check", q: "Rs 10,000 is due in three years. With 8% a year compounded annually, what is it worth today, and how do you get there?", numeric: { expr: "10000/1.08**3", value: 7938.32 },
          full: "10,000 divided by 1.08 cubed is about Rs 7,938.", part: "Discount it by dividing by 1.08 to the power 3.",
          rubric: [
            { t: "Divide Rs 10,000 by 1.08³.", s: 6, ask: "", any: [/divid|discount/, /1\.08 ?(\^|\*\*)? ?(3|cube)/, /\/ ?\(? ?1\.08/, /\b79(3[0-9]|4[0-5])(\.\d+)?\b/], soft: [/1\.08/] },
            { t: "That gives about Rs 7,938.", s: 6, ask: "", any: [/\b79(3[0-9]|4[0-5])(\.\d+)?\b/, /7\.9[34]\d* ?k/], soft: [/\b(79|7[89])\d\d\b/] }] }] },
    { id: "f4", source: "fin-l3", rank: 2, slides: "12", text: "A fixed payment forever is worth the payment divided by the rate.",
      items: [{ type: "application", q: "A trust pays Rs 6,000 every year, forever. At 8%, what is it worth today, and which formula did you use?", numeric: { expr: "6000/0.08", value: 75000 },
        full: "6000/0.08 = Rs 75,000, using payment divided by rate.", part: "Payment divided by the rate.",
        rubric: [
          { t: "Use the perpetuity formula: payment ÷ rate.", s: 12, ask: "What do you do with the payment and the rate?", step: "Which amount at 8% pays Rs 6,000 a year?", any: [/perpetuit/, /(payment|c|cash flow|6000)[^.]{0,20}(divided|over|\/|by)[^.]{0,12}(rate|r\b|0?\.08|8)/, /c ?\/ ?r/, /\b75000\b/], soft: [/divid/] },
          { t: "Rs 75,000.", s: 12, ask: "Now put the numbers in. What do you get?", step: "6,000 ÷ 0.08.", any: [/\b75000\b/, /\b75 ?(k|thousand)/, /0?\.75 ?lakh/], soft: [/\d{4,}/] }] }] },
    { id: "f5", source: "fin-l4", rank: 1, slides: "7 to 8", text: "Accept a project when its NPV is positive: that is the value it adds.",
      items: [
        { type: "application", q: "A machine costs Rs 1,00,000. Its future cash flows are worth Rs 1,12,000 today. What is the NPV, and should the firm buy it?", numeric: { expr: "112000-100000", value: 12000 },
          full: "NPV is Rs 12,000. Yes, buy it, because a positive NPV adds value.", part: "The NPV is 12,000.",
          rubric: [
            { t: "NPV = Rs 1,12,000 − Rs 1,00,000 = Rs 12,000.", s: 7, ask: "What is left after you pay for the machine?", step: "Value of the cash flows minus the cost.", any: [/\b12000\b/, /\b12 ?(k\b|thousand)/, /twelve thousand/, /0?\.12 ?lakh/], soft: [/npv/] },
            { t: "Yes, buy it: the NPV is positive, so it adds value.", s: 8, ask: "What does the sign of the NPV tell the firm to do?", step: "Compare the NPV with zero.", any: [/\byes\b/, /(should|must|can|will) (\w+ )?(buy|accept|invest|go ahead|take)/, /(buy|accept|go ahead|invest)[^.]{0,40}(positive|because|since|as)/, /positive[^.]{0,40}(buy|accept|invest|value)/, /^(buy|accept)/, /\bbuy it\b/, /go ahead/, /(,|so|and|then) (buy|accept|invest)\b/], not: [/(not|don't|shouldn't) (buy|accept|invest)/], soft: [/positive/] }] },
        { type: "recall", q: "State the NPV rule, and say what a positive NPV means for the firm.",
          full: "Accept if NPV is above zero. It means the project adds that much value to the firm.", part: "Accept the project if NPV is positive.",
          rubric: [
            { t: "Accept when NPV is positive.", s: 8, ask: "Which sign should the NPV have?", step: "Compare it with zero.", any: [/(accept|invest|take|go|buy|do)[^.]{0,40}(positive|above zero|> ?0|more than (0|zero)|greater than (0|zero))/, /(positive|above zero|> ?0)[^.]{0,40}(accept|invest|take|buy|good)/], soft: [/positive|accept/] },
            { t: "The project adds that much value to the firm.", s: 8, ask: "Who is richer, and by how much?", step: "NPV is in rupees, not per cent.", any: [/(add|creat|increas|rais|gain)\w*[^.]{0,30}(value|wealth|worth)/, /(value|wealth)[^.]{0,30}(add|creat|increas|ris|grow)/, /richer/], soft: [/value|profit/] }] }] },
    { id: "f6", source: "fin-l5", rank: 1, slides: "11", text: "When only one of two projects can be chosen, use NPV, because IRR ignores size.",
      items: [{ type: "discrimination", q: "Two projects, only one can be chosen. IRR prefers the small one, NPV the large one. Which do you follow, and why?",
        full: "Follow NPV, because IRR is a percentage and ignores the size of the project.", part: "Follow NPV.",
        rubric: [
          { t: "Follow NPV.", s: 11, ask: "Which one is measured in rupees?", step: "The firm can spend rupees, not percentages.", any: [/(follow|choose|use|go with|pick|prefer|trust)?[^.]{0,20}\bnpv\b/, /(large|big)\w* (one|project)/], not: [/\b(follow|choose|use|go with|pick|trust) (the )?irr/], soft: [] },
          { t: "IRR is a percentage and ignores the size of the project.", s: 11, ask: "What does a percentage hide?", step: "50% of Rs 100, or 20% of Rs 1,000?", any: [/irr[^.]{0,60}(size|scale|percent|%|ignore|big|large|small|rate)/, /(size|scale)/, /percent/, /(value|wealth|rupee)\w*/], soft: [/irr/] }] }] },
    { id: "f7", source: "fin-l6", rank: 1, slides: "6 to 7", text: "CAPM: required return = risk-free rate + beta × (market return − risk-free rate).",
      items: [{ type: "application", q: "The risk-free rate is 7%, the market returns 13% and a share has a beta of 1.2. What return does CAPM ask for, and what does beta measure?", numeric: { expr: "7+1.2*(13-7)", value: 14.2 },
        full: "7 + 1.2 x 6 = 14.2%. Beta measures how much the share moves with the market.", part: "It asks for 14.2%.",
        rubric: [
          { t: "7 + 1.2 × (13 − 7) = 14.2%.", s: 7, ask: "How much does the market pay above the risk-free rate, and how much of that does this share need?", step: "The market premium is 13 − 7 = 6.", any: [/\b14\.2\b/], soft: [/\d/] },
          { t: "Beta measures how strongly the share moves with the market (systematic risk).", s: 6, ask: "Beta compares the share's moves with what?", step: "If the market falls 10%, what does a beta of 1.2 suggest?", any: [/(market|systematic)[^.]{0,30}risk/, /(mov|sensitiv|respond|react|volatil|swing|chang)\w*[^.]{0,40}market/, /market[^.]{0,40}(mov|sensitiv|respond|react|chang)/, /systematic/], soft: [/risk/] }] }] },
    { id: "f8", source: "fin-l6", rank: 2, slides: "12 to 13", text: "Diversification removes firm-specific risk but not market risk.",
      items: [{ type: "recall", q: "You go from 2 shares to 40. Which risk falls, and which one stays?",
        full: "Firm-specific risk falls. Market risk stays.", part: "Firm-specific risk falls.",
        rubric: [
          { t: "Firm-specific risk falls.", s: 12, ask: "Which risk belongs to one company only?", step: "Think of a factory fire at one firm.", any: [/(firm|company|stock|share)[- ]?specific/, /unsystematic|idiosyncratic|diversifiable/, /unique risk/, /(individual|single) (firm|company|stock|share)/], soft: [/risk/] },
          { t: "Market-wide risk stays.", s: 13, ask: "Which risk hits all 40 at once?", step: "Think of a recession.", any: [/market/, /\bsystematic/, /non[- ]?diversifiable|undiversifiable/, /recession|economy|economic/], not: [/market( risk)? (falls|goes|disappears|is removed)/], soft: [] }] }] }
  ];

  /* The student's five weeks before the demo. Anything not listed was answered in full.
     r1, r2, r3 are scheduled reviews; q1, q2, q3 are the re-queues two days later; c is the Monday check. */
  const history = {
    start: "2027-01-04",
    skipped: ["2027-01-26"],            /* Republic Day: she tapped "Skip today" */
    scores: {
      e2: { r2: 0.5, c: 0 }, e3: { r1: 0.5 }, e4: { r1: 0.5, r3: 0.5, q3: 0.5 }, e5: { r1: 0.5 }, e6: { r1: 0 }, e7: { r1: 0.5 }, e8: { r1: 0.5 },
      m2: { r1: 0.5, c: 0.5 }, m3: { r1: 0.5 }, m4: { r2: 0.5 }, m6: { r1: 0.5 }, m7: { r2: 0.5 },
      f1: { c: 0.5 }, f2: { r1: 0.5 }, f4: { r1: 0.5 }, f6: { r1: 0.5 }, f8: { r1: 0.5 }
    }
  };

  const api = { courses, sources, ideas, history, lecture7Id: "eco-l7" };
  root.RLContent = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
