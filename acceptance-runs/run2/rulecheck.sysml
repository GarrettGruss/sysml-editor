package RuleCheck {
  doc /* Deliberately broken: a multiplicity whose lower bound is above its upper bound. */
  part def Widget { doc /* A thing. */ }
  part broken : Widget [5..2] { doc /* Lower bound 5 is above upper bound 2. */ }
}
