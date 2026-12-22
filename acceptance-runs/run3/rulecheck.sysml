package RuleCheck {
  doc /* Deliberately broken rule for the acceptance run. */
  part def Wheel;
  part def Axle {
    part wheels : Wheel [5..2];
  }
}
