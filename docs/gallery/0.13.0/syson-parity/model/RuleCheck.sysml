package RuleCheck {
  doc /* Deliberately broken rule: a multiplicity whose lower bound is above its upper bound. */
  part def Wheel { doc /* A wheel. */ }
  part def Axle {
    doc /* An axle with an impossible wheel count. */
    part wheels : Wheel [5..2];
  }
}
