
Design a DoDAF 2.02 architecture for an emergency dispatch system that takes 911 calls and sends responders to incidents. A responder must be dispatched within 90 seconds of the call being answered.

In the same model, also do the following. Write new content as SysML text and check it with `sysml check`. Do refactors (rename, delete with impact, move to a file, duplicate, redefine, visibility) through the `sysml` CLI or the editor tools. Do diagrams, selections and other live-editor steps through the editor tools.

1. Model call handling as an activity that runs from a start to a done through at least three steps, with one decision whose branches are guarded by conditions. The incident report comes into the activity and the dispatch order goes out of it. Draw it as an action flow.
2. Give the responder unit a life cycle with the states available, en route and on scene, a starting state, and transitions triggered by events. At least one state does something on entry, while it is active and on exit. The responder unit exhibits this life cycle. Draw it as a state transition view.
3. Connect the dispatch console's radio to the responder unit's radio through ports that state their direction, with an interface between the two ports. Create one of the ports with a direction and then change it. Bind the console's radio port to the dispatch centre's outside radio port. Allocate each system function to the system that performs it. Make the ambulances a subset of all responder units. Draw these links.
4. Make ambulance, fire engine and police car the alternative kinds of responder unit, and add one example configuration that picks one of them. Show an incident's dispatch phase as a time slice of the incident and the moment of dispatch as a snapshot.
5. Write the 90-second limit as a value, the dispatch-time check as a constraint and the guards from item 1 as expressions. Change one of them after it is created and read it back. Try one expression that is not valid and note what `sysml check` or the set-expression tool reports.
6. Give the dispatch-time requirement a constraint it requires and one it assumes (for example, that the call has a location), the caller and the dispatcher as stakeholders, and the concern it frames.
7. Add use cases: a caller reports an emergency, which includes locating the caller. The caller and the dispatcher are actors and the dispatch system is the subject. Draw them, then move the use cases into a file of their own with the move tool or the CLI.
8. Duplicate one responder unit together with its contents, and keep the name the editor gives the copy.
9. Add a legacy pager to the dispatcher's equipment and show it on a diagram. Then retire it: first find out what deleting it would affect, then delete it and leave nothing dangling.
10. Make one internal part of a system private.
11. In a package named RuleCheck, deliberately break one SysML rule, for example a multiplicity whose lower bound is above its upper bound. Keep it parseable with every name resolved. Leave the problem in place and note which rule `sysml check` names.
12. Find which diagrams show the dispatcher and which elements refer to the incident report.
13. Select the dispatcher in the Model tree, the dispatch-time requirement in the requirements editor and the responder unit in the SysML text, in that order, and read back what the editor reports as selected and where the last selection was made.
14. On the diagram from item 3, add a frame and the banner UNCLASSIFIED, pin one node and fade another, then save the diagram.

Keep a log in LOG.md: for each numbered item, the tool you used and the part of its result that shows it worked, or the refusal and its reason.

