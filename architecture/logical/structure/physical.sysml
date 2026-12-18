/* Structure of the PhysicalModeler: level 3 subcomponents, ports and their code. Owner: B4. */
package StructurePhysical {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of PhysicalModeler and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- PhysicalExtractor ---- */
    #System part def ExtractorFramework {
        doc /* The extractor framework: one extractor per language behind tree-sitter, import resolution across files and the per-file facts they return.
            Code: crates/sysml-physical/src/extract/mod.rs. */
        perform action extract : ExtractPhysical;
        port callApi : ~CallPort;
    }
    #System part def RustExtractor {
        doc /* Extracts modules, public functions, types and call edges from Rust source.
            Code: crates/sysml-physical/src/extract/rust.rs. */
        perform action extractRust : ExtractRustFacts;
    }
    #System part def TypeScriptExtractor {
        doc /* Extracts modules, exports and call edges from TypeScript source.
            Code: crates/sysml-physical/src/extract/typescript.rs. */
        perform action extractTs : ExtractTypeScriptFacts;
    }
    #System part def PythonExtractor {
        doc /* Extracts modules, functions and classes from Python source.
            Code: crates/sysml-physical/src/extract/python.rs. */
        perform action extractPython : ExtractPythonFacts;
    }
    #System part def PhysicalModelBuilder {
        doc /* Builds the physical model from the extracted facts and renders it as deterministic SysML text with CodeRef anchors; embeds the CodeRef and Infrastructure metadata library.
            Code: crates/sysml-physical/src/{model,library}.rs. */
        perform action build : BuildPhysicalModel;
        port callApi : ~CallPort;
        port call : CallPort;
    }
    #System part def PhysicalIdAssigner {
        doc /* Assigns stable e_ IDs to the generated model, matching old and new elements by hash so a move keeps the ID.
            Code: crates/sysml-physical/src/ids.rs. */
        perform action assignIds : AssignPhysicalIds;
        port call : CallPort;
    }

    /* ---- AllocationManager ---- */
    #System part def AllocationFileCodec {
        doc /* Parses and writes allocations.sysml: allocation elements carrying @Allocation with source and target IDs or a target glob, sorted and deterministic.
            Code: crates/sysml-physical/src/alloc.rs. */
        perform action codec : ReadWriteAllocations;
        port callApi : ~CallPort;
    }
    #System part def AllocationEditor {
        doc /* Adds or removes allocations from a logical element to a physical element or a folder glob, for sysml physical allocate and sysml_physical_allocate.
            Code: crates/sysml-physical/src/allocate.rs. */
        perform action allocateTo : AllocateLogical;
        port call : CallPort;
    }
    #System part def GlobMatcher {
        doc /* Minimal glob matching for the include, exclude and infrastructure patterns of [physical] and for target globs.
            Code: crates/sysml-physical/src/glob.rs. */
        perform action matchGlob : MatchGlobs;
    }

    /* ---- PhysicalRunner ---- */
    #System part def PhysicalConfigReader {
        doc /* Reads the [physical] table of sysml.toml: source, languages, roots, include, exclude, infrastructure, depth, call-edge-limit, untraced and architecture-check.
            Code: crates/sysml-physical/src/config.rs. */
        perform action config : ReadPhysicalConfig;
        port callApi : ~CallPort;
    }
    #System part def PhysicalVerbRunner {
        doc /* The operations behind sysml physical extract, check and allocate: reads config, runs the extractor, the checker or the allocation editor and builds the report.
            Code: crates/sysml-physical/src/{lib,run}.rs. */
        perform action run : RunPhysicalVerb;
        port callApi : ~CallPort;
        port call : CallPort;
    }
    #System part def PhysicalToolHandlers {
        doc /* The agent tool handlers sysml_physical_extract, sysml_physical_allocate and sysml_physical_check; they call the same functions as the CLI.
            Code: crates/sysml-physical/src/tools.rs. */
        perform action serve : ServePhysicalTools;
        port call : CallPort;
    }

}
