package RuleCheck {
  doc /* Deliberately broken: a multiplicity whose lower bound is above its upper bound. */
  part def Widget;
  part def Rack {
    part widgets : Widget [5..2];
  }
}
