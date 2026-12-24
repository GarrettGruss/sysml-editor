package FlowInitExtensions {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    private import InterfacesL1::*;
    private import Context::*;
    private import SystemStructure::*;
    private import CliStructure::Cli;
    private import RustCoreStructure::RustCore;
    private import SysmlPhysicalStructure::SysmlPhysical;
    doc /* The flow of sysml init in a folder: what it does with the extensions that registered an init. */

    #OperationalActivity use case def InitExtensions {
        doc /* The modeler runs sysml init in a folder. Every registered extension that fits plans its steps (the physical model writes the table for the code it finds, planning writes the skill sysml-planning), the core checks all plans against the disk, and only when all hold are the files written, with sysml.toml last. A folder that has a sysml.toml is refused; there sysml physical init and sysml planning init do one extension each. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : InitExtensionsFlow;
    }
    #UserFlow action def InitExtensionsFlow {
        doc /* sysml init chooses the extensions with --with and --without, or those that fit; each plans, the core resolves the plans without writing, and a refusal writes nothing. With --dry-run the plans are only printed. An extension that does not fit is skipped. */
        attribute plansHoldAndNoDryRun : Boolean;
        part modeler : Context::Modeler {
            perform action runInit {
                doc /* The modeler runs sysml init, optionally with --with, --without or --dry-run. */
            }
            perform action readOutcome {
                doc /* The modeler reads for each extension which files and tables were written or kept, what a dry run would write, or why nothing was written. */
            }
        }
        part cli : Cli {
            perform action chooseExtensions : FnCli::Manifests::InitProjectCommand {
                doc /* The command takes the extensions that fit the folder or are asked for and leaves out those named in --without. */
            }
            perform action planPlanning : FnCli::Skills::PlanPlanningInit {
                doc /* Planning always fits: it plans the skill sysml-planning at the root of the git repository, and names a personal copy that differs. */
            }
            perform action printOutcome : FnCli::Commands::WrapInEnvelope {
                doc /* The command prints the steps of each extension as text or JSON; when a plan does not hold it says why, that nothing was written, and which --without leaves the extension out. */
            }
        }
        part sysmlPhysical : SysmlPhysical {
            perform action planPhysical : FnSysmlPhysical::Running::PlanPhysicalInit {
                doc /* The physical model fits when the folder has code: it plans the table [physical] with the languages and source folders it found, and the library file physical/Physical.sysml. */
            }
        }
        part rustCore : RustCore {
            perform action resolvePlans : FnRustCore::Manifests::ResolveInitPlans {
                doc /* The core checks every plan against the disk and sysml.toml: a file that differs is kept and reported, a path stays in the repository. */
            }
            perform action writeFiles : FnRustCore::Manifests::WriteInitFiles {
                doc /* The core writes the files one after the other, each beside its place and then renamed: the starter model, the files of the extensions and, last, sysml.toml with the added tables. So after a failure the command can be run again. */
            }
        }
        first start then modeler.runInit;
        succession flow typedInit of CommandArguments from modeler.runInit to cli.chooseExtensions {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        succession flow askPhysicalPlan of PhysicalRequest from cli.chooseExtensions to sysmlPhysical.planPhysical {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        succession flow physicalPlan of PhysicalReport from sysmlPhysical.planPhysical to cli.planPlanning {
            @Via { interfaceName = "cliPhysicalCalls"; }
        }
        succession flow askResolution of CoreRequest from cli.planPlanning to rustCore.resolvePlans {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        decide plansVerdict;
        first rustCore.resolvePlans then plansVerdict;
        first plansVerdict if plansHoldAndNoDryRun then rustCore.writeFiles;
        first plansVerdict if not plansHoldAndNoDryRun then cli.printOutcome;
        succession flow writtenFiles of CoreResult from rustCore.writeFiles to cli.printOutcome {
            @Via { interfaceName = "cliCoreCalls"; }
        }
        succession flow outcome of Envelope from cli.printOutcome to modeler.readOutcome {
            @Via { interfaceName = "modelerCommandLine"; }
        }
        first modeler.readOutcome then done;
    }
}
