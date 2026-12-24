# Spec Delta

## ADDED Requirements

### Requirement: Planned functions
A logical function whose `StatusInfo` says `open` SHALL NOT be reported as unallocated. When such a function is allocated to code, `sysml physical check` and `sysml validate` SHALL report a warning that the function is built and its status is out of date.

#### Scenario: Function before its code
- **WHEN** an `action def` has the status `open` and no allocation
- **THEN** `sysml physical check` reports nothing for it

#### Scenario: Forgotten status
- **WHEN** an `action def` has the status `open` and an allocation to an existing entry point
- **THEN** `sysml physical check` reports a warning that names the function

#### Scenario: No status
- **WHEN** an `action def` without a status has no allocation
- **THEN** the error is the same as before
