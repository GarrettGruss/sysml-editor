package RuleCheck {
  doc /* Deliberate rule violation kept for the acceptance run. */
  part def Wheel { doc /* A wheel. */ }
  part def Cart {
    doc /* A cart whose wheel count has its lower bound above its upper bound. */
    part wheels : Wheel [5..2] { doc /* Wheels with an impossible multiplicity. */ }
  }
}
