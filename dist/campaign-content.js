// Frozen published v1/v2 campaign contract; never derive from the live catalog.
// Keep these historical IDs, ordering and reward values unchanged.
export const LEGACY_V1_MISSION_ID='discovery.problem-vs-solution';
export const LEGACY_V2_CAMPAIGN=[
 {id:'discovery.problem-vs-solution',xp:10,questions:[{id:'observe-problem',optionIds:['opt-a','opt-b','opt-c']},{id:'hypothesis',optionIds:['opt-a','opt-b','opt-c']},{id:'next-test',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'discovery.user-interview',xp:10,questions:[{id:'start-interview',optionIds:['opt-a','opt-b','opt-c']},{id:'dig-deeper',optionIds:['opt-a','opt-b','opt-c']},{id:'research-note',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'discovery.hypothesis-test',xp:10,questions:[{id:'choose-prototype',optionIds:['opt-a','opt-b','opt-c']},{id:'success-criterion',optionIds:['opt-a','opt-b','opt-c']},{id:'decide-result',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'design.user-flow',xp:10,questions:[{id:'define-flow',optionIds:['opt-a','opt-b','opt-c']},{id:'alternate-state',optionIds:['opt-a','opt-b','opt-c']},{id:'implementation-brief',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'design.prototype',xp:10,questions:[{id:'first-build',optionIds:['opt-a','opt-b','opt-c']},{id:'compare-variants',optionIds:['opt-a','opt-b','opt-c']},{id:'usability-task',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'design.acceptance',xp:10,questions:[{id:'constrain-scope',optionIds:['opt-a','opt-b','opt-c']},{id:'testable-criterion',optionIds:['opt-a','opt-b','opt-c']},{id:'acceptance-check',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'engineering.architecture',xp:10,questions:[{id:'architecture-fit',optionIds:['opt-a','opt-b','opt-c']},{id:'locate-change',optionIds:['opt-a','opt-b','opt-c']},{id:'scope-work',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'engineering.decomposition',xp:10,questions:[{id:'order-work',optionIds:['opt-a','opt-b','opt-c']},{id:'organize-agents',optionIds:['opt-a','opt-b','opt-c']},{id:'dependency-risk',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'engineering.review',xp:10,questions:[{id:'branch-change',optionIds:['opt-a','opt-b','opt-c']},{id:'compare-implementation',optionIds:['opt-a','opt-b','opt-c']},{id:'next-check',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'quality.risk',xp:10,questions:[{id:'priority-risk',optionIds:['opt-a','opt-b','opt-c']},{id:'integration-test',optionIds:['opt-a','opt-b','opt-c']},{id:'e2e-test',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'quality.reproduce',xp:10,questions:[{id:'reproduction',optionIds:['opt-a','opt-b','opt-c']},{id:'compare-race',optionIds:['opt-a','opt-b','opt-c']},{id:'prevent-regression',optionIds:['opt-a','opt-b','opt-c']}]},
 {id:'quality.gate',xp:10,questions:[{id:'block-failing-release',optionIds:['opt-a','opt-b','opt-c']},{id:'deploy-evidence',optionIds:['opt-a','opt-b','opt-c']},{id:'release-report',optionIds:['opt-a','opt-b','opt-c']}]},
];
