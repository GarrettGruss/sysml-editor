package SysmlPhysicalStructure {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import InnerPhysical::*;
    private import FnSysmlPhysical::*;
    doc /* The parts of SysmlPhysical: its components and, below them, the leaf components that own the code. */

    #System #Subsystem part def SysmlPhysical {
        doc /* The logical-physical mapping tool: it extracts modules and public entry points from source code into a generated SysML model with stable IDs, keeps allocations from logical elements to code, and reports drift. */
        part extraction : Extraction;
        part mapping : Mapping;
        part operations : Operations;
        port cliPhysicalCalls : ~CliPhysicalCallsPort;
        port serverPhysicalCalls : ~ServerPhysicalCallsPort;
        port physicalCoreCalls : PhysicalCoreCallsPort;
        port bridgePhysicalCalls : ~BridgePhysicalCallsPort;
        port fileAccessSysmlPhysical : WorkspaceFileAccessPort;
        bind fileAccessSysmlPhysical = operations.fileAccessSysmlPhysical;
        bind cliPhysicalCalls = operations.cliPhysicalCalls;
        bind serverPhysicalCalls = operations.serverPhysicalCalls;
        bind physicalCoreCalls = mapping.physicalCoreCalls;
        bind bridgePhysicalCalls = operations.bridgePhysicalCalls;
        interface physicalExtractionCalls : PhysicalExtractionCalls connect operations.physicalExtractionCalls to extraction.physicalExtractionCalls;
        interface physicalMappingCalls : PhysicalMappingCalls connect operations.physicalMappingCalls to mapping.physicalMappingCalls;
    }

    #Component part def Extraction {
        doc /* Reads source code and writes the generated physical model. */
        part sourceExtraction : SourceExtraction;
        part physicalIds : PhysicalIds;
        port physicalExtractionCalls : ~PhysicalExtractionCallsPort;
        bind physicalExtractionCalls = sourceExtraction.physicalExtractionCalls;
        interface physicalIdSource : PhysicalIdSource connect physicalIds.physicalIdSource to sourceExtraction.physicalIdSource;
    }

    #Leaf part def SourceExtraction {
        doc /* Reads Rust, TypeScript and Python files with tree-sitter into modules, entry points and dependency edges, and renders them as SysML text. */
        @Owns { glob = "crates/sysml-physical/src/extract/**"; }
        @Owns { glob = "crates/sysml-physical/src/model.rs"; }
        port physicalExtractionCalls : ~PhysicalExtractionCallsPort;
        port physicalIdSource : ~PhysicalIdSourcePort;
        perform action extractSourceFacts : Extracting::ExtractSourceFacts;
        perform action renderPhysicalModel : Extracting::RenderPhysicalModel;
    }

    #Leaf part def PhysicalIds {
        doc /* Gives generated elements stable IDs across moves and renames by matching the code reference, then the symbol hash. */
        @Owns { glob = "crates/sysml-physical/src/ids.rs"; }
        port physicalIdSource : PhysicalIdSourcePort;
        perform action matchPhysicalIds : Identity::MatchPhysicalIds;
    }

    #Component part def Mapping {
        doc /* The links between logical elements and code, and the check of those links. */
        part allocationRecords : AllocationRecords;
        part driftCheck : DriftCheck;
        port physicalCoreCalls : PhysicalCoreCallsPort;
        port physicalMappingCalls : ~PhysicalMappingCallsPort;
        bind physicalCoreCalls = driftCheck.physicalCoreCalls;
        bind physicalMappingCalls = driftCheck.physicalMappingCalls;
        interface physicalDriftReads : PhysicalDriftReads connect allocationRecords.physicalDriftReads to driftCheck.physicalDriftReads;
    }

    #Leaf part def AllocationRecords {
        doc /* The allocation file: add and remove allocations of logical elements to modules, entry points or globs, by ID. */
        @Owns { glob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
        port physicalDriftReads : PhysicalDriftReadsPort;
        perform action allocateLogicalElement : Allocation::AllocateLogicalElement;
        perform action readAllocations : Allocation::ReadAllocations;
    }

    #Leaf part def DriftCheck {
        doc /* Reports logical functions without allocation, code that traces to no logical element, allocations to removed symbols and, optionally, code dependencies between components that have no interface. */
        @Owns { glob = "crates/sysml-physical/src/check.rs"; }
        port physicalCoreCalls : PhysicalCoreCallsPort;
        port physicalMappingCalls : ~PhysicalMappingCallsPort;
        port physicalDriftReads : ~PhysicalDriftReadsPort;
        perform action checkPhysicalDrift : Drift::CheckPhysicalDrift;
        perform action checkArchitectureInterfaces : Drift::CheckArchitectureInterfaces;
    }

    #Component part def Operations {
        doc /* Settings and the entry points that the command line, server and agent tools call. */
        part physicalConfig : PhysicalConfig;
        part physicalRun : PhysicalRun;
        port cliPhysicalCalls : ~CliPhysicalCallsPort;
        port serverPhysicalCalls : ~ServerPhysicalCallsPort;
        port bridgePhysicalCalls : ~BridgePhysicalCallsPort;
        port physicalExtractionCalls : PhysicalExtractionCallsPort;
        port physicalMappingCalls : PhysicalMappingCallsPort;
        port fileAccessSysmlPhysical : WorkspaceFileAccessPort;
        bind fileAccessSysmlPhysical = physicalRun.fileAccessSysmlPhysical;
        bind cliPhysicalCalls = physicalRun.cliPhysicalCalls;
        bind serverPhysicalCalls = physicalRun.serverPhysicalCalls;
        bind bridgePhysicalCalls = physicalRun.bridgePhysicalCalls;
        bind physicalExtractionCalls = physicalRun.physicalExtractionCalls;
        bind physicalMappingCalls = physicalRun.physicalMappingCalls;
        interface physicalSettingsReads : PhysicalSettingsReads connect physicalRun.physicalSettingsReads to physicalConfig.physicalSettingsReads;
    }

    #Leaf part def PhysicalConfig {
        doc /* The [physical] table of sysml.toml, the embedded metadata library and the crate's module list. */
        @Owns { glob = "crates/sysml-physical/src/{config,library,lib}.rs"; }
        @Owns { glob = "crates/sysml-physical/Cargo.toml"; }
        port physicalSettingsReads : ~PhysicalSettingsReadsPort;
        perform action readPhysicalSettings : Settings::ReadPhysicalSettings;
        perform action providePhysicalLibrary : Settings::ProvidePhysicalLibrary;
    }

    #Leaf part def PhysicalRun {
        doc /* The operations behind extract, allocate and check and the matching agent tools. */
        @Owns { glob = "crates/sysml-physical/src/{run,tools}.rs"; }
        port cliPhysicalCalls : ~CliPhysicalCallsPort;
        port serverPhysicalCalls : ~ServerPhysicalCallsPort;
        port bridgePhysicalCalls : ~BridgePhysicalCallsPort;
        port physicalExtractionCalls : PhysicalExtractionCallsPort;
        port physicalMappingCalls : PhysicalMappingCallsPort;
        port physicalSettingsReads : PhysicalSettingsReadsPort;
        port fileAccessSysmlPhysical : WorkspaceFileAccessPort;
        perform action extractPhysicalModelToDisk : Running::ExtractPhysicalModelToDisk;
        perform action checkPhysicalProject : Running::CheckPhysicalProject;
        perform action answerPhysicalTool : Running::AnswerPhysicalTool;
    }
}
