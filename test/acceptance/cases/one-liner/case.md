# Case: one-liner

## Starting input

Design a DoDAF 2.02 architecture for an emergency dispatch system that takes 911 calls and sends responders to incidents.

## Must contain

- capability: Receive emergency calls
- capability: Dispatch responders
- performer: Caller
- performer: Dispatcher
- performer: Responder
- exchange: incident report from caller to dispatcher (found also when the report reaches the dispatcher through an intermediary performer, e.g. a call taker)
- exchange: dispatch order from dispatcher to responder
- system: call handling system
- view: SV-1 structure diagram with composition and specialisation edges
- requirement: dispatch a responder within a stated time after a call is answered (a TBD placeholder or a value flagged "(TBR)" for the time counts as found)

## Runs

3

## Models

Builder: sonnet, high. Grader: opus, low.
