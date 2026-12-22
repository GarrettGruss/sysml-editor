// Allocations of logical elements to physical ones (hand-maintained, D176).
// source is an e_ ID from .sysml/ids.json, and so is target: a rename or move keeps them valid.
// targetGlob replaces target: a glob over @CodeRef paths (`;` separates patterns, a leading
// `!` excludes, {a,b} lists alternatives); it covers every module and entry point it matches.
// targetPath and targetSymbol only name the target in messages if it is removed.
package Allocations {
    private import Physical::*;
    allocation a_e_025e8ktrdpbk_07882110 {
        @Allocation { source = "e_025e8ktrdpbk"; target = "e_pj9wh3j78209"; targetPath = "src/agent-tools/editor-surfaces.ts"; targetSymbol = "src/agent-tools/editor-surfaces"; }
    }
    allocation a_e_02ft3qepzty7_ca953920 {
        @Allocation { source = "e_02ft3qepzty7"; target = "e_75yfp6nw71tb"; targetPath = "src/diagram/spoken.ts"; targetSymbol = "src/diagram/spoken"; }
    }
    allocation a_e_03gv8napc03p_4dcdf453 {
        @Allocation { source = "e_03gv8napc03p"; target = "e_vzshpwewaa4c"; targetPath = "scripts/install.sh"; targetSymbol = "scripts/install.sh"; }
    }
    allocation a_e_043f3a1nyv7y_012dc448 {
        @Allocation { source = "e_043f3a1nyv7y"; targetGlob = "crates/sysml-core/src/tools/{requirements_tools,requirements_model}.rs"; }
    }
    allocation a_e_04cnddf528ak_a74eae18 {
        @Allocation { source = "e_04cnddf528ak"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_04f5e4fk670n_0f2384c0 {
        @Allocation { source = "e_04f5e4fk670n"; target = "e_evhd4zhqxfp1"; targetPath = "src/model-service/server-ops.ts"; targetSymbol = "src/model-service/server-ops"; }
    }
    allocation a_e_04f5e4fk670n_f5717984 {
        @Allocation { source = "e_04f5e4fk670n"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_06w9jzkc6frp_95a615c6 {
        @Allocation { source = "e_06w9jzkc6frp"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_08g36jfx2jc5_95a615c6 {
        @Allocation { source = "e_08g36jfx2jc5"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_09rt3q2scngf_5444377d {
        @Allocation { source = "e_09rt3q2scngf"; targetGlob = "src/webview/diagram/{svg,renderer}.ts"; }
    }
    allocation a_e_0bkx809t1y0y_7aa43682 {
        @Allocation { source = "e_0bkx809t1y0y"; target = "e_npbgpwrn8v8d"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_0k02rdjsvjxr_33944e61 {
        @Allocation { source = "e_0k02rdjsvjxr"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_0ksh7e9yrtbg_18dc5950 {
        @Allocation { source = "e_0ksh7e9yrtbg"; target = "e_99021dv58vqk"; targetPath = "src/tree/library-commands.ts"; targetSymbol = "src/tree/library-commands"; }
    }
    allocation a_e_0ma6q39mfqck_91ea50b7 {
        @Allocation { source = "e_0ma6q39mfqck"; target = "e_fns4z3fjy4zr"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs"; }
    }
    allocation a_e_0pmksz6gh1yb_144b3e48 {
        @Allocation { source = "e_0pmksz6gh1yb"; target = "e_xp2y1fxjmv9z"; targetPath = "src/agent-integration.ts"; targetSymbol = "src/agent-integration"; }
    }
    allocation a_e_0pwrrj34yg47_2343b9e4 {
        @Allocation { source = "e_0pwrrj34yg47"; target = "e_w7826w1jrc1d"; targetPath = "src/webview/viewer/main.ts"; targetSymbol = "src/webview/viewer/main"; }
    }
    allocation a_e_0vz4kc0bkg8w_ba625221 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_feda391b {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_50571f54 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_77b0ed7c {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_9e21b89a {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_5f9f519e {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_67858fe5 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_7e2509f1 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_5bf660cb {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_29bfab5a {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_aa29d463 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_497f03bb {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_eb0bd847 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_d6472b95 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_9c35ca38 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_1d9a701e {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_55b2ad54 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_dcc97c9a {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_99d58584 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_2962ba5a {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_1fdbfcd8 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_c3f91ab9 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_c5fae75f {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_4a847086 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_0vz4kc0bkg8w_6c1d3072 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_88451103 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_1a393eb3 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_18d6be1a {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_50dfdc2f {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_c8ba2c8c {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_440a2d34 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_725640bd {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_9efa69f5 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_1f7de515 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_78e98478 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_3b331676 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_431940b4 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_1a9acde8 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_d867d25e {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_e03e264a {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_94cdddc9 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_b03274fa {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_5ad94e61 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_3d9f753b {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_8153f92c {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_12ac286d {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_2bf5f6f0 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_5eda9a4d {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_c7063f60 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_193bc895 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_0vz4kc0bkg8w_0c5aa883 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_14b7de24 {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_927ec3ec {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_0vz4kc0bkg8w_7f7dd286 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_0vz4kc0bkg8w_c5e687bb {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_0vz4kc0bkg8w_6a71686a {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_0vz4kc0bkg8w_33944e61 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_0vz4kc0bkg8w_d0938b61 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_0vz4kc0bkg8w_bd2217df {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_0vz4kc0bkg8w_e9dd15f7 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_0vz4kc0bkg8w_086e5475 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_0vz4kc0bkg8w_22ec104d {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_0vz4kc0bkg8w_0c9b2a42 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_0vz4kc0bkg8w_f1e6a419 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_0vz4kc0bkg8w_afa47e79 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_0vz4kc0bkg8w_a74eae18 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_0vz4kc0bkg8w_2d07127a {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_0vz4kc0bkg8w_83c058c2 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_0vz4kc0bkg8w_b6cfc0b1 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_0vz4kc0bkg8w_8d2004e3 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_0vz4kc0bkg8w_57019d4c {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_0vz4kc0bkg8w_2200f141 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_0vz4kc0bkg8w_c1dcaef9 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_0vz4kc0bkg8w_36f688bd {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_0xrbt4q1cfgv_c7d24c6c {
        @Allocation { source = "e_0xrbt4q1cfgv"; target = "e_jb198gr576e5"; targetPath = "crates/sysml-core/src/tools/write.rs"; targetSymbol = "crates::sysml-core::tools::write"; }
    }
    allocation a_e_0y64ndtgwh64_67858fe5 {
        @Allocation { source = "e_0y64ndtgwh64"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_0y6hncbf4cp0_04c4247a {
        @Allocation { source = "e_0y6hncbf4cp0"; target = "e_2rbwsvgw50me"; targetPath = "src/webview/diagram/drawn-routes.ts"; targetSymbol = "src/webview/diagram/drawn-routes"; }
    }
    allocation a_e_0yjtq95cvvx7_36cc9660 {
        @Allocation { source = "e_0yjtq95cvvx7"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_0yjtq95cvvx7_e4f73650 {
        @Allocation { source = "e_0yjtq95cvvx7"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_10r6qs0vrvcj_108b84fd {
        @Allocation { source = "e_10r6qs0vrvcj"; target = "e_xsnbq1d6qx8c"; targetPath = "crates/sysml-ls/src/hub.rs"; targetSymbol = "crates::sysml-ls::hub"; }
    }
    allocation a_e_12bfw99yk8sk_83c058c2 {
        @Allocation { source = "e_12bfw99yk8sk"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_16579hbkqh6s_af85abe0 {
        @Allocation { source = "e_16579hbkqh6s"; target = "e_211mps0bs2gk"; targetPath = "src/shared/model/behavior.ts"; targetSymbol = "src/shared/model/behavior"; }
    }
    allocation a_e_1896hfqzc83m_09f389ce {
        @Allocation { source = "e_1896hfqzc83m"; targetGlob = "src/agent-tools/{ui-tools,ui-support}.ts"; }
    }
    allocation a_e_19a9hqe0adsd_83c058c2 {
        @Allocation { source = "e_19a9hqe0adsd"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_1a7zfm1tpevk_1f404b22 {
        @Allocation { source = "e_1a7zfm1tpevk"; targetGlob = "crates/sysml-physical/src/{config,library,lib}.rs"; }
    }
    allocation a_e_1b8t5t93tmhm_23108e47 {
        @Allocation { source = "e_1b8t5t93tmhm"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_1e7yae1s2yy9_6c1d3072 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_88451103 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_1a393eb3 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_18d6be1a {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_1e7yae1s2yy9_50dfdc2f {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_1e7yae1s2yy9_c8ba2c8c {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_440a2d34 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_725640bd {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_9efa69f5 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_1f7de515 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_78e98478 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_3b331676 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_431940b4 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_1a9acde8 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_1e7yae1s2yy9_d867d25e {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_e03e264a {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_94cdddc9 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_b03274fa {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_5ad94e61 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_3d9f753b {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_8153f92c {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_1e7yae1s2yy9_12ac286d {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_1e7yae1s2yy9_2bf5f6f0 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_5eda9a4d {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_c7063f60 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_193bc895 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_1e7yae1s2yy9_0c5aa883 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_1e7yae1s2yy9_14b7de24 {
        @Allocation { source = "e_1e7yae1s2yy9"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_1e7yae1s2yy9_927ec3ec {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_1e7yae1s2yy9_6a71686a {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_1e7yae1s2yy9_2d07127a {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_1ey38e3f7yj8_14c85b74 {
        @Allocation { source = "e_1ey38e3f7yj8"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_1hfdbec3c2qb_5ad94e61 {
        @Allocation { source = "e_1hfdbec3c2qb"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_1jmsdq567kzy_95a615c6 {
        @Allocation { source = "e_1jmsdq567kzy"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_1pwzx0cysekf_927ec3ec {
        @Allocation { source = "e_1pwzx0cysekf"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_1qwpyh9bpd7r_086e5475 {
        @Allocation { source = "e_1qwpyh9bpd7r"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_1sjbg29jth60_ede49c6b {
        @Allocation { source = "e_1sjbg29jth60"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_20c1zrwzeb76_c179b56a {
        @Allocation { source = "e_20c1zrwzeb76"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_20scehap00dj_15225ad6 {
        @Allocation { source = "e_20scehap00dj"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_2106b5jam6cr_83c058c2 {
        @Allocation { source = "e_2106b5jam6cr"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_21hpxw9w1bxk_b77b67f6 {
        @Allocation { source = "e_21hpxw9w1bxk"; target = "e_15jednpd3d91"; targetPath = "src/dodaf/allocation.ts"; targetSymbol = "src/dodaf/allocation"; }
    }
    allocation a_e_21r6v14tan8a_83c058c2 {
        @Allocation { source = "e_21r6v14tan8a"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_22ca0chtvpce_8cc5a3f8 {
        @Allocation { source = "e_22ca0chtvpce"; target = "e_d88aggg79gbe"; targetPath = "src/client/restart-policy.ts"; targetSymbol = "src/client/restart-policy"; }
    }
    allocation a_e_22ca0chtvpce_1b7790db {
        @Allocation { source = "e_22ca0chtvpce"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_22n5nem5qfqh_650375c2 {
        @Allocation { source = "e_22n5nem5qfqh"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_22qyzjyr5q4c_927ec3ec {
        @Allocation { source = "e_22qyzjyr5q4c"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_250vyze0x653_b498d370 {
        @Allocation { source = "e_250vyze0x653"; target = "e_fbesrwx2mbkt"; targetPath = "src/client/rename-save.ts"; targetSymbol = "src/client/rename-save"; }
    }
    allocation a_e_255nkz5apmnz_7b3dd0ce {
        @Allocation { source = "e_255nkz5apmnz"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_261vr66zgnr4_6d567a7d {
        @Allocation { source = "e_261vr66zgnr4"; target = "e_j26xp8w1v33j"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list"; }
    }
    allocation a_e_265rvxhdx1zv_021f3613 {
        @Allocation { source = "e_265rvxhdx1zv"; target = "e_4wwm459we0vd"; targetPath = "crates/sysml-cli/src/diagrams_cmd.rs"; targetSymbol = "crates::sysml-cli::diagrams_cmd"; }
    }
    allocation a_e_26nyxj40a56k_33944e61 {
        @Allocation { source = "e_26nyxj40a56k"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_27tyz01nard7_c88e4680 {
        @Allocation { source = "e_27tyz01nard7"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_2avt1hnxt7md_3b331676 {
        @Allocation { source = "e_2avt1hnxt7md"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_2bxdnvxcdqpx_77b0ed7c {
        @Allocation { source = "e_2bxdnvxcdqpx"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_2cx89b1p73dd_44901415 {
        @Allocation { source = "e_2cx89b1p73dd"; target = "e_7y3a2jsm9hvy"; targetPath = "crates/sysml-physical/src/library.rs"; targetSymbol = "crates::sysml-physical::library"; }
    }
    allocation a_e_2d02wbd4pqhc_831a0b40 {
        @Allocation { source = "e_2d02wbd4pqhc"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_2gcw0j5tmgjn_c5e687bb {
        @Allocation { source = "e_2gcw0j5tmgjn"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_2gkbp0rek67v_d433052b {
        @Allocation { source = "e_2gkbp0rek67v"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_2hgk2jv5tewf_88451103 {
        @Allocation { source = "e_2hgk2jv5tewf"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_2hrbdkz0meqg_2d07127a {
        @Allocation { source = "e_2hrbdkz0meqg"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_2j5w9a58jb5v_03f98110 {
        @Allocation { source = "e_2j5w9a58jb5v"; target = "e_zcpxgz62rmns"; targetPath = "src/dodaf/diagram-builds.ts"; targetSymbol = "src/dodaf/diagram-builds"; }
    }
    allocation a_e_2krkx7vaq7cp_086e5475 {
        @Allocation { source = "e_2krkx7vaq7cp"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_2mzhrmtk5h6a_42d7999a {
        @Allocation { source = "e_2mzhrmtk5h6a"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_2ngn2wvqr3at_927ec3ec {
        @Allocation { source = "e_2ngn2wvqr3at"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_2p3s75zz6h63_99d58584 {
        @Allocation { source = "e_2p3s75zz6h63"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_2q1bshqea4rg_662681c0 {
        @Allocation { source = "e_2q1bshqea4rg"; target = "e_dsnkds5k2kw1"; targetPath = "src/tree/outline-view.ts"; targetSymbol = "src/tree/outline-view"; }
    }
    allocation a_e_2rcknnbn0913_54365d82 {
        @Allocation { source = "e_2rcknnbn0913"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_2srmn4qwh5gv_7b3dd0ce {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_2srmn4qwh5gv_a24b5b6c {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_ka29fy6bp0wd"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model"; }
    }
    allocation a_e_2srmn4qwh5gv_45ee5cce {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_qhtv9re97xar"; targetPath = "src/tree/options.ts"; targetSymbol = "src/tree/options"; }
    }
    allocation a_e_2srmn4qwh5gv_7bb15830 {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_v71smt7et9b5"; targetPath = "src/tree/project-roots.ts"; targetSymbol = "src/tree/project-roots"; }
    }
    allocation a_e_2srmn4qwh5gv_61b790a0 {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_z2g6swchent6"; targetPath = "src/tree/related.ts"; targetSymbol = "src/tree/related"; }
    }
    allocation a_e_2teegp4wwmty_feda391b {
        @Allocation { source = "e_2teegp4wwmty"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_2yhegpaxpdn7_927ec3ec {
        @Allocation { source = "e_2yhegpaxpdn7"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_2yk0ts2d8fa0_c179b56a {
        @Allocation { source = "e_2yk0ts2d8fa0"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_2zngbfnjttg2_95a615c6 {
        @Allocation { source = "e_2zngbfnjttg2"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_2zs6jgzmpttc_55f19468 {
        @Allocation { source = "e_2zs6jgzmpttc"; target = "e_e55t4kt4jt2y"; targetPath = "src/webview/diagram/swimlanes.ts"; targetSymbol = "src/webview/diagram/swimlanes"; }
    }
    allocation a_e_2zxegjf5n1nx_2343b9e4 {
        @Allocation { source = "e_2zxegjf5n1nx"; target = "e_w7826w1jrc1d"; targetPath = "src/webview/viewer/main.ts"; targetSymbol = "src/webview/viewer/main"; }
    }
    allocation a_e_3242wra7sm6e_f870a033 {
        @Allocation { source = "e_3242wra7sm6e"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_3242wra7sm6e_f431b52c {
        @Allocation { source = "e_3242wra7sm6e"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_32ef3ws3kdc4_012dc448 {
        @Allocation { source = "e_32ef3ws3kdc4"; targetGlob = "crates/sysml-core/src/tools/{requirements_tools,requirements_model}.rs"; }
    }
    allocation a_e_330xen4208gp_650375c2 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_330xen4208gp_9b62c291 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_330xen4208gp_54365d82 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_330xen4208gp_5babf68c {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_330xen4208gp_a1bc1594 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_330xen4208gp_4a847086 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_330xen4208gp_ec90a8ea {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "scripts/{gallery-add,gallery-build,gallery-lib,viewer-data}.ts"; }
    }
    allocation a_e_330xen4208gp_6c1d3072 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_330xen4208gp_88451103 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_330xen4208gp_1a393eb3 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_330xen4208gp_18d6be1a {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_330xen4208gp_50dfdc2f {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_330xen4208gp_c8ba2c8c {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_330xen4208gp_440a2d34 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_330xen4208gp_725640bd {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_330xen4208gp_9efa69f5 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_330xen4208gp_1f7de515 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_330xen4208gp_78e98478 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_330xen4208gp_3b331676 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_330xen4208gp_431940b4 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_330xen4208gp_1a9acde8 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_330xen4208gp_d867d25e {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_330xen4208gp_e03e264a {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_330xen4208gp_c10c6d61 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/markdown/{plugin,preview}.ts"; }
    }
    allocation a_e_330xen4208gp_94cdddc9 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_330xen4208gp_b03274fa {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_330xen4208gp_5ad94e61 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_330xen4208gp_3d9f753b {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_330xen4208gp_8153f92c {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_330xen4208gp_12ac286d {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_330xen4208gp_2bf5f6f0 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_330xen4208gp_5eda9a4d {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_330xen4208gp_c7063f60 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_330xen4208gp_193bc895 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_330xen4208gp_07a4c1ef {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/webview/markdown/**"; }
    }
    allocation a_e_330xen4208gp_0c5aa883 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_330xen4208gp_14b7de24 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_330xen4208gp_b5f48eb7 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/webview/viewer/{data,load,levels,router}.ts"; }
    }
    allocation a_e_330xen4208gp_fe4f1a35 {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
    }
    allocation a_e_330xen4208gp_927ec3ec {
        @Allocation { source = "e_330xen4208gp"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_330xen4208gp_6a71686a {
        @Allocation { source = "e_330xen4208gp"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_330xen4208gp_48c97aa8 {
        @Allocation { source = "e_330xen4208gp"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_330xen4208gp_d0938b61 {
        @Allocation { source = "e_330xen4208gp"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_330xen4208gp_bd2217df {
        @Allocation { source = "e_330xen4208gp"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_330xen4208gp_54710faf {
        @Allocation { source = "e_330xen4208gp"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_330xen4208gp_23108e47 {
        @Allocation { source = "e_330xen4208gp"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_330xen4208gp_f1e6a419 {
        @Allocation { source = "e_330xen4208gp"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_330xen4208gp_d068c893 {
        @Allocation { source = "e_330xen4208gp"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_330xen4208gp_afa47e79 {
        @Allocation { source = "e_330xen4208gp"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_330xen4208gp_2d07127a {
        @Allocation { source = "e_330xen4208gp"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_330xen4208gp_83c058c2 {
        @Allocation { source = "e_330xen4208gp"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_330xen4208gp_ef4bacef {
        @Allocation { source = "e_330xen4208gp"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_330xen4208gp_2200f141 {
        @Allocation { source = "e_330xen4208gp"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_33jnwg9a64pc_36cc9660 {
        @Allocation { source = "e_33jnwg9a64pc"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_33jnwg9a64pc_e4f73650 {
        @Allocation { source = "e_33jnwg9a64pc"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_37tr9qx75pn8_6a856469 {
        @Allocation { source = "e_37tr9qx75pn8"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_3d3cmv3vx3hv_9f927ac4 {
        @Allocation { source = "e_3d3cmv3vx3hv"; target = "e_qtp82zcqrjtz"; targetPath = "src/webview/diagram/layout-lines.ts"; targetSymbol = "src/webview/diagram/layout-lines"; }
    }
    allocation a_e_3fqdnh1w21j3_d6472b95 {
        @Allocation { source = "e_3fqdnh1w21j3"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_3k0wfpfgfpaw_de6f4b4c {
        @Allocation { source = "e_3k0wfpfgfpaw"; targetGlob = "scripts/{gallery-add,gallery-lib}.ts"; }
    }
    allocation a_e_3k28q2dqsrzf_c1a7b9aa {
        @Allocation { source = "e_3k28q2dqsrzf"; target = "e_cntv0cxny6c5"; targetPath = "crates/sysml-core/src/ids/mod.rs"; targetSymbol = "crates::sysml-core::ids"; }
    }
    allocation a_e_3mg5qapbf57a_d16177b9 {
        @Allocation { source = "e_3mg5qapbf57a"; target = "e_ay9ktzsc24bj"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest"; }
    }
    allocation a_e_3phqyckbaeds_6c1d3072 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_3phqyckbaeds_88451103 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_3phqyckbaeds_1a393eb3 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_3phqyckbaeds_18d6be1a {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_3phqyckbaeds_50dfdc2f {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_3phqyckbaeds_c8ba2c8c {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_3phqyckbaeds_440a2d34 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_3phqyckbaeds_725640bd {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_3phqyckbaeds_9efa69f5 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_3phqyckbaeds_1f7de515 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_3phqyckbaeds_78e98478 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_3phqyckbaeds_3b331676 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_3phqyckbaeds_431940b4 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_3phqyckbaeds_1a9acde8 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_3phqyckbaeds_d867d25e {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_3phqyckbaeds_e03e264a {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_3phqyckbaeds_94cdddc9 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_3phqyckbaeds_b03274fa {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_3phqyckbaeds_5ad94e61 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_3phqyckbaeds_3d9f753b {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_3phqyckbaeds_8153f92c {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_3phqyckbaeds_12ac286d {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_3phqyckbaeds_2bf5f6f0 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_3phqyckbaeds_5eda9a4d {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_3phqyckbaeds_c7063f60 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_3phqyckbaeds_193bc895 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_3phqyckbaeds_15225ad6 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_3phqyckbaeds_14c85b74 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_3phqyckbaeds_6c585e56 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_3phqyckbaeds_d1912758 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_3phqyckbaeds_91e6cf93 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_3phqyckbaeds_1fe9bb8f {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_3phqyckbaeds_0c5aa883 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_3phqyckbaeds_14b7de24 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_3phqyckbaeds_f870a033 {
        @Allocation { source = "e_3phqyckbaeds"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_3phqyckbaeds_c179b56a {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_3phqyckbaeds_927ec3ec {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_3phqyckbaeds_6a71686a {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_3phqyckbaeds_2d07127a {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_3phqyckbaeds_f431b52c {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_3skphezfxq6g_91ea50b7 {
        @Allocation { source = "e_3skphezfxq6g"; target = "e_fns4z3fjy4zr"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs"; }
    }
    allocation a_e_3t11m383pxxr_95a615c6 {
        @Allocation { source = "e_3t11m383pxxr"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_3te98361sq1j_8d2004e3 {
        @Allocation { source = "e_3te98361sq1j"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_3tkzs9k4kmg7_47f39bb3 {
        @Allocation { source = "e_3tkzs9k4kmg7"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_3v7sbn0c8wy1_b31e75e8 {
        @Allocation { source = "e_3v7sbn0c8wy1"; target = "e_zw6ff7mfcy89"; targetPath = "src/webview/diagram/marker.ts"; targetSymbol = "src/webview/diagram/marker"; }
    }
    allocation a_e_3vxk342rvmsc_aa52ffa0 {
        @Allocation { source = "e_3vxk342rvmsc"; target = "e_jnweyka1zgqk"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_3wmssda6tnxz_83c058c2 {
        @Allocation { source = "e_3wmssda6tnxz"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_3x39p0dpy7q8_1b7790db {
        @Allocation { source = "e_3x39p0dpy7q8"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_3yy5e7c5dwme_c110c20e {
        @Allocation { source = "e_3yy5e7c5dwme"; target = "e_f2p4mk10z34v"; targetPath = "crates/sysml-core/src/model/names.rs"; targetSymbol = "crates::sysml-core::model::names"; }
    }
    allocation a_e_40630ew7s0dy_dbaa10d5 {
        @Allocation { source = "e_40630ew7s0dy"; target = "e_gf20jj1rfa8x"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run"; }
    }
    allocation a_e_4305cy1y6xsn_e7d95ca0 {
        @Allocation { source = "e_4305cy1y6xsn"; target = "e_e8f3p4cnq630"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements"; }
    }
    allocation a_e_46pgyrgwnq7s_6d567a7d {
        @Allocation { source = "e_46pgyrgwnq7s"; target = "e_j26xp8w1v33j"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list"; }
    }
    allocation a_e_4ahcq387x0n7_6c1d3072 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_88451103 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_1a393eb3 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_18d6be1a {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_4ahcq387x0n7_50dfdc2f {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_4ahcq387x0n7_c8ba2c8c {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_440a2d34 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_725640bd {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_9efa69f5 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_1f7de515 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_78e98478 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_3b331676 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_431940b4 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_1a9acde8 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_4ahcq387x0n7_d867d25e {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_e03e264a {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_94cdddc9 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_b03274fa {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_5ad94e61 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_3d9f753b {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_8153f92c {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_4ahcq387x0n7_12ac286d {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_4ahcq387x0n7_2bf5f6f0 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_5eda9a4d {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_c7063f60 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_193bc895 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_15225ad6 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_14c85b74 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_6c585e56 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_d1912758 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_91e6cf93 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_1fe9bb8f {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_4ahcq387x0n7_0c5aa883 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_4ahcq387x0n7_14b7de24 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_4ahcq387x0n7_f870a033 {
        @Allocation { source = "e_4ahcq387x0n7"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_4ahcq387x0n7_c179b56a {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_4ahcq387x0n7_927ec3ec {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_4ahcq387x0n7_6a71686a {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_4ahcq387x0n7_2d07127a {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_4ahcq387x0n7_f431b52c {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_4b471hasdnfe_2962ba5a {
        @Allocation { source = "e_4b471hasdnfe"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_4c2ec8zmp08f_95a615c6 {
        @Allocation { source = "e_4c2ec8zmp08f"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_4cbwg5f0xqfb_0cad20bf {
        @Allocation { source = "e_4cbwg5f0xqfb"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_4cf5bajer2rg_6c585e56 {
        @Allocation { source = "e_4cf5bajer2rg"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_4d68m9yfq3n7_7aa43682 {
        @Allocation { source = "e_4d68m9yfq3n7"; target = "e_npbgpwrn8v8d"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_4dbf2dwdeyrt_ede49c6b {
        @Allocation { source = "e_4dbf2dwdeyrt"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_4dh4qd911epp_5f9f519e {
        @Allocation { source = "e_4dh4qd911epp"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_4em3netzd35q_c5e687bb {
        @Allocation { source = "e_4em3netzd35q"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_4ent4z91zhcg_1f07f298 {
        @Allocation { source = "e_4ent4z91zhcg"; target = "e_rfkwqnsbfemp"; targetPath = "src/diagram/visibility-commands.ts"; targetSymbol = "src/diagram/visibility-commands"; }
    }
    allocation a_e_4f51q12cwe8m_83c058c2 {
        @Allocation { source = "e_4f51q12cwe8m"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_4hnxcqp5wnx3_30c228a4 {
        @Allocation { source = "e_4hnxcqp5wnx3"; targetGlob = "src/webview/requirements/{main,doc-menu}.ts"; }
    }
    allocation a_e_4nbq2sg8ev52_eacce720 {
        @Allocation { source = "e_4nbq2sg8ev52"; target = "e_hm23149bgv2n"; targetPath = "src/dodaf/plan.ts"; targetSymbol = "src/dodaf/plan"; }
    }
    allocation a_e_4qvsgte6gd24_a44ba368 {
        @Allocation { source = "e_4qvsgte6gd24"; target = "e_3vbdys421kjm"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_4rx742e23nmz_f5717984 {
        @Allocation { source = "e_4rx742e23nmz"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_4tpnyc18chg2_041b974e {
        @Allocation { source = "e_4tpnyc18chg2"; target = "e_eqkxhgr8445x"; targetPath = "src/webview/diagram/keymap.ts"; targetSymbol = "src/webview/diagram/keymap"; }
    }
    allocation a_e_4waf048aammd_aa2cce7f {
        @Allocation { source = "e_4waf048aammd"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_4y86y03t6z1r_84180b7d {
        @Allocation { source = "e_4y86y03t6z1r"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_4z25srdctn77_84180b7d {
        @Allocation { source = "e_4z25srdctn77"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_4zpe3v9n34ek_3abd84b2 {
        @Allocation { source = "e_4zpe3v9n34ek"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_52m67vy3ygk2_e783acca {
        @Allocation { source = "e_52m67vy3ygk2"; target = "e_z5b8qtemb35g"; targetPath = "scripts/gallery-viewer.ts"; targetSymbol = "scripts/gallery-viewer"; }
    }
    allocation a_e_52p14f37ns7s_ba625221 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_52p14f37ns7s_feda391b {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_52p14f37ns7s_50571f54 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_52p14f37ns7s_77b0ed7c {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_52p14f37ns7s_9e21b89a {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_52p14f37ns7s_5f9f519e {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_52p14f37ns7s_67858fe5 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_52p14f37ns7s_7e2509f1 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_52p14f37ns7s_5bf660cb {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_52p14f37ns7s_29bfab5a {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_52p14f37ns7s_aa29d463 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_52p14f37ns7s_497f03bb {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_52p14f37ns7s_eb0bd847 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_52p14f37ns7s_d6472b95 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_52p14f37ns7s_9c35ca38 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_52p14f37ns7s_1d9a701e {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_52p14f37ns7s_55b2ad54 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_52p14f37ns7s_dcc97c9a {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_52p14f37ns7s_99d58584 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_52p14f37ns7s_2962ba5a {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_52p14f37ns7s_1fdbfcd8 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_52p14f37ns7s_c3f91ab9 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_52p14f37ns7s_c5fae75f {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_52p14f37ns7s_4a847086 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_52p14f37ns7s_e4805c0f {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_52p14f37ns7s_6c1d3072 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_52p14f37ns7s_88451103 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_52p14f37ns7s_1a393eb3 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_52p14f37ns7s_18d6be1a {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_52p14f37ns7s_50dfdc2f {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_52p14f37ns7s_c8ba2c8c {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_52p14f37ns7s_440a2d34 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_52p14f37ns7s_725640bd {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_52p14f37ns7s_9efa69f5 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_52p14f37ns7s_1f7de515 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_52p14f37ns7s_78e98478 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_52p14f37ns7s_3b331676 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_52p14f37ns7s_431940b4 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_52p14f37ns7s_1a9acde8 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_52p14f37ns7s_d867d25e {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_52p14f37ns7s_e03e264a {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_52p14f37ns7s_71ad71c9 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_52p14f37ns7s_f1bedda1 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_52p14f37ns7s_94cdddc9 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_52p14f37ns7s_b03274fa {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_52p14f37ns7s_5ad94e61 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_52p14f37ns7s_3d9f753b {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_52p14f37ns7s_8153f92c {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_52p14f37ns7s_12ac286d {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_52p14f37ns7s_2bf5f6f0 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_52p14f37ns7s_42d7999a {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_52p14f37ns7s_5eda9a4d {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_52p14f37ns7s_c7063f60 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_52p14f37ns7s_193bc895 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_52p14f37ns7s_15225ad6 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_52p14f37ns7s_14c85b74 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_52p14f37ns7s_6c585e56 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_52p14f37ns7s_d1912758 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_52p14f37ns7s_91e6cf93 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_52p14f37ns7s_1fe9bb8f {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_52p14f37ns7s_0c5aa883 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_52p14f37ns7s_14b7de24 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_52p14f37ns7s_f870a033 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_52p14f37ns7s_9a764048 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_52p14f37ns7s_ddeff76a {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_52p14f37ns7s_c179b56a {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_52p14f37ns7s_927ec3ec {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_52p14f37ns7s_7f7dd286 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_52p14f37ns7s_95f2e2b0 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_52p14f37ns7s_c5e687bb {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_52p14f37ns7s_6a71686a {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_52p14f37ns7s_33944e61 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_52p14f37ns7s_d0938b61 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_52p14f37ns7s_bd2217df {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_52p14f37ns7s_e9dd15f7 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_52p14f37ns7s_086e5475 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_52p14f37ns7s_22ec104d {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_52p14f37ns7s_0c9b2a42 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_52p14f37ns7s_f1e6a419 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_52p14f37ns7s_ea056448 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_52p14f37ns7s_afa47e79 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_52p14f37ns7s_bdbc4b00 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_52p14f37ns7s_a74eae18 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_52p14f37ns7s_2d07127a {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_52p14f37ns7s_83c058c2 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_52p14f37ns7s_b6cfc0b1 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_52p14f37ns7s_8d2004e3 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_52p14f37ns7s_f431b52c {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_52p14f37ns7s_57019d4c {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_52p14f37ns7s_2200f141 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_52p14f37ns7s_c1dcaef9 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_52p14f37ns7s_36f688bd {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_52p14f37ns7s_aa2cce7f {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_56pzteyv4ce6_aaeb70fa {
        @Allocation { source = "e_56pzteyv4ce6"; target = "e_bz5atb5tpkf9"; targetPath = "crates/sysml-core/src/edit/list_names.rs"; targetSymbol = "crates::sysml-core::edit::list_names"; }
    }
    allocation a_e_56v9yv5dy0r5_ede49c6b {
        @Allocation { source = "e_56v9yv5dy0r5"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_582xs4chrezh_83c058c2 {
        @Allocation { source = "e_582xs4chrezh"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_58956kyj9eh6_95a615c6 {
        @Allocation { source = "e_58956kyj9eh6"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_58z5bwcayhvh_9be4f010 {
        @Allocation { source = "e_58z5bwcayhvh"; target = "e_zn9ffabwj8eg"; targetPath = "src/dodaf/library.ts"; targetSymbol = "src/dodaf/library"; }
    }
    allocation a_e_59147vjppzp0_f5717984 {
        @Allocation { source = "e_59147vjppzp0"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_5bn6b25g2wpf_642870e0 {
        @Allocation { source = "e_5bn6b25g2wpf"; target = "e_eef9hd0301xr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
    allocation a_e_5c0xdhh83g6k_c5fae75f {
        @Allocation { source = "e_5c0xdhh83g6k"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_5cec4g3skc4x_ddeff76a {
        @Allocation { source = "e_5cec4g3skc4x"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_5dkj1js2rr31_95a615c6 {
        @Allocation { source = "e_5dkj1js2rr31"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_5f492amxmbfs_0cad20bf {
        @Allocation { source = "e_5f492amxmbfs"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_5j7epbcqb0ag_ba625221 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_feda391b {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_50571f54 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_77b0ed7c {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_9e21b89a {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_5f9f519e {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_67858fe5 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_7e2509f1 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_5bf660cb {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_5j7epbcqb0ag_29bfab5a {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_5j7epbcqb0ag_aa29d463 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_5j7epbcqb0ag_497f03bb {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_5j7epbcqb0ag_eb0bd847 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_5j7epbcqb0ag_d6472b95 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_9c35ca38 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_1d9a701e {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_55b2ad54 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_dcc97c9a {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_99d58584 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_2962ba5a {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_1fdbfcd8 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_c3f91ab9 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_c5fae75f {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_4a847086 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_5j7epbcqb0ag_6c1d3072 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_88451103 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_1a393eb3 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_18d6be1a {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_5j7epbcqb0ag_50dfdc2f {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_5j7epbcqb0ag_c8ba2c8c {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_440a2d34 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_725640bd {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_9efa69f5 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_1f7de515 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_78e98478 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_3b331676 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_431940b4 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_1a9acde8 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_5j7epbcqb0ag_d867d25e {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_e03e264a {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_94cdddc9 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_b03274fa {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_5ad94e61 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_3d9f753b {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_8153f92c {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_5j7epbcqb0ag_12ac286d {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_5j7epbcqb0ag_2bf5f6f0 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_5eda9a4d {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_c7063f60 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_193bc895 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_5j7epbcqb0ag_0c5aa883 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_5j7epbcqb0ag_14b7de24 {
        @Allocation { source = "e_5j7epbcqb0ag"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_5j7epbcqb0ag_927ec3ec {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_5j7epbcqb0ag_7f7dd286 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_5j7epbcqb0ag_c5e687bb {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_5j7epbcqb0ag_6a71686a {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_5j7epbcqb0ag_33944e61 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_5j7epbcqb0ag_d0938b61 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_5j7epbcqb0ag_bd2217df {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_5j7epbcqb0ag_e9dd15f7 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_5j7epbcqb0ag_086e5475 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_5j7epbcqb0ag_22ec104d {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_5j7epbcqb0ag_0c9b2a42 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_5j7epbcqb0ag_f1e6a419 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_5j7epbcqb0ag_afa47e79 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_5j7epbcqb0ag_a74eae18 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_5j7epbcqb0ag_2d07127a {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_5j7epbcqb0ag_83c058c2 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_5j7epbcqb0ag_b6cfc0b1 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_5j7epbcqb0ag_8d2004e3 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_5j7epbcqb0ag_57019d4c {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_5j7epbcqb0ag_2200f141 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_5j7epbcqb0ag_c1dcaef9 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_5j7epbcqb0ag_36f688bd {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_5rg3kcx9pexv_07a4c1ef {
        @Allocation { source = "e_5rg3kcx9pexv"; targetGlob = "src/webview/markdown/**"; }
    }
    allocation a_e_5rk9spje82kc_ae089ca0 {
        @Allocation { source = "e_5rk9spje82kc"; target = "e_ybkcnejehqqd"; targetPath = "crates/sysml-core/src/edit/redefine.rs"; targetSymbol = "crates::sysml-core::edit::redefine"; }
    }
    allocation a_e_5tetv6j47asw_b6cfc0b1 {
        @Allocation { source = "e_5tetv6j47asw"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_5vp7g5bqgjc4_2348b12a {
        @Allocation { source = "e_5vp7g5bqgjc4"; target = "e_7r2wrz62xkf3"; targetPath = "crates/sysml-core/src/tools/guide_tool.rs"; targetSymbol = "crates::sysml-core::tools::guide_tool"; }
    }
    allocation a_e_5xqs5djcfjx9_d7193c6e {
        @Allocation { source = "e_5xqs5djcfjx9"; target = "e_ygj3tbwv29dg"; targetPath = "crates/sysml-core/src/edit/variability.rs"; targetSymbol = "crates::sysml-core::edit::variability"; }
    }
    allocation a_e_5y2y1zxdev9q_23108e47 {
        @Allocation { source = "e_5y2y1zxdev9q"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_5zcj5emn43fh_330b4aa0 {
        @Allocation { source = "e_5zcj5emn43fh"; target = "e_41dw4vcge44r"; targetPath = "src/webview/diagram/zoom-detail.ts"; targetSymbol = "src/webview/diagram/zoom-detail"; }
    }
    allocation a_e_63fckvpbhjqc_06ae661c {
        @Allocation { source = "e_63fckvpbhjqc"; target = "e_9t7khcnhgkxp"; targetPath = "crates/sysml-core/src/edit/decl.rs"; targetSymbol = "crates::sysml-core::edit::decl"; }
    }
    allocation a_e_64dc9xrstgzb_22ec104d {
        @Allocation { source = "e_64dc9xrstgzb"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_67bta9nc9p62_814b8b98 {
        @Allocation { source = "e_67bta9nc9p62"; target = "e_b4m8kbj36g67"; targetPath = "src/requirements/gaps.ts"; targetSymbol = "src/requirements/gaps"; }
    }
    allocation a_e_69hh3p666fyh_afc87fd2 {
        @Allocation { source = "e_69hh3p666fyh"; target = "e_byqgmp9b9882"; targetPath = "crates/sysml-core/src/edit/delete.rs"; targetSymbol = "crates::sysml-core::edit::delete"; }
    }
    allocation a_e_69w9jnrv1skg_3b77e104 {
        @Allocation { source = "e_69w9jnrv1skg"; target = "e_xczm4kw3kdw5"; targetPath = "src/requirements/relations.ts"; targetSymbol = "src/requirements/relations"; }
    }
    allocation a_e_6bcx924rg2wk_6c1d3072 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_88451103 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_1a393eb3 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_18d6be1a {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_6bcx924rg2wk_50dfdc2f {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_6bcx924rg2wk_c8ba2c8c {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_440a2d34 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_725640bd {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_9efa69f5 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_1f7de515 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_78e98478 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_3b331676 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_431940b4 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_1a9acde8 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_6bcx924rg2wk_d867d25e {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_e03e264a {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_94cdddc9 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_b03274fa {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_5ad94e61 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_3d9f753b {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_8153f92c {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_6bcx924rg2wk_12ac286d {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_6bcx924rg2wk_2bf5f6f0 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_5eda9a4d {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_c7063f60 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_193bc895 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_15225ad6 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_14c85b74 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_6c585e56 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_d1912758 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_91e6cf93 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_1fe9bb8f {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_6bcx924rg2wk_0c5aa883 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_6bcx924rg2wk_14b7de24 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_6bcx924rg2wk_f870a033 {
        @Allocation { source = "e_6bcx924rg2wk"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_6bcx924rg2wk_c179b56a {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_6bcx924rg2wk_927ec3ec {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_6bcx924rg2wk_6a71686a {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_6bcx924rg2wk_2d07127a {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_6bcx924rg2wk_f431b52c {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_6c000w0ame0w_a74eae18 {
        @Allocation { source = "e_6c000w0ame0w"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_6dtdf5qqyjzz_927ec3ec {
        @Allocation { source = "e_6dtdf5qqyjzz"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_6fc18n2dd5vr_ed3defb4 {
        @Allocation { source = "e_6fc18n2dd5vr"; target = "e_gpszxxt8qs9a"; targetPath = "src/diagram/diagram-index.ts"; targetSymbol = "src/diagram/diagram-index"; }
    }
    allocation a_e_6ffhq9ej35mw_95a615c6 {
        @Allocation { source = "e_6ffhq9ej35mw"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_6fmvrsgrtq5w_36f688bd {
        @Allocation { source = "e_6fmvrsgrtq5w"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_6h4mx6v57js6_60dff636 {
        @Allocation { source = "e_6h4mx6v57js6"; target = "e_3n45jnpz5pt9"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools"; }
    }
    allocation a_e_6hgc6s030j8f_d5233fcc {
        @Allocation { source = "e_6hgc6s030j8f"; target = "e_sm9p4sapf7f4"; targetPath = "src/requirements/protocol.ts"; targetSymbol = "src/requirements/protocol"; }
    }
    allocation a_e_6hty9trtggv4_ded58fc8 {
        @Allocation { source = "e_6hty9trtggv4"; target = "e_taadtby0sx1k"; targetPath = "src/webview/diagram/layout-size.ts"; targetSymbol = "src/webview/diagram/layout-size"; }
    }
    allocation a_e_6jkdnctwsd6v_36f5a8f1 {
        @Allocation { source = "e_6jkdnctwsd6v"; target = "e_2y74p93mm3j5"; targetPath = "crates/sysml-cli/src/apply_cmd.rs"; targetSymbol = "crates::sysml-cli::apply_cmd"; }
    }
    allocation a_e_6jv8rdpanctw_ba2c1039 {
        @Allocation { source = "e_6jv8rdpanctw"; target = "e_8vehqj8k075e"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock"; }
    }
    allocation a_e_6k31g4bznxkp_b63625e6 {
        @Allocation { source = "e_6k31g4bznxkp"; target = "e_pnffd3bc5am9"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit"; }
    }
    allocation a_e_6kb1kxask4n8_c5e687bb {
        @Allocation { source = "e_6kb1kxask4n8"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_6mywhjrpkbq7_f18f1c0a {
        @Allocation { source = "e_6mywhjrpkbq7"; target = "e_y0wagkbpv4qh"; targetPath = "src/webview/diagram/labels.ts"; targetSymbol = "src/webview/diagram/labels"; }
    }
    allocation a_e_6p3v4nrnvx06_d1c33fdb {
        @Allocation { source = "e_6p3v4nrnvx06"; target = "e_wyb613twhy1k"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless"; }
    }
    allocation a_e_6pbyd1dqjj4r_635d2360 {
        @Allocation { source = "e_6pbyd1dqjj4r"; target = "e_ewb7795pghvv"; targetPath = "src/dodaf/workspace-files.ts"; targetSymbol = "src/dodaf/workspace-files"; }
    }
    allocation a_e_6r01p1a3zfv8_021f3613 {
        @Allocation { source = "e_6r01p1a3zfv8"; target = "e_4wwm459we0vd"; targetPath = "crates/sysml-cli/src/diagrams_cmd.rs"; targetSymbol = "crates::sysml-cli::diagrams_cmd"; }
    }
    allocation a_e_6s657c8hxgmt_c88e4680 {
        @Allocation { source = "e_6s657c8hxgmt"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_6s8tbbyky0rk_4301f2b0 {
        @Allocation { source = "e_6s8tbbyky0rk"; target = "e_nvzy0ze28w4y"; targetPath = "crates/sysml-core/src/format/mod.rs"; targetSymbol = "crates::sysml-core::format"; }
    }
    allocation a_e_6t1wqymjg61q_36cc9660 {
        @Allocation { source = "e_6t1wqymjg61q"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_6t1wqymjg61q_e4f73650 {
        @Allocation { source = "e_6t1wqymjg61q"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_6tnavh9gvey9_e4f73650 {
        @Allocation { source = "e_6tnavh9gvey9"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_6v7cmf3cc142_27f5d402 {
        @Allocation { source = "e_6v7cmf3cc142"; target = "e_p2j7b9hryjjm"; targetPath = "src/command-events.ts"; targetSymbol = "src/command-events"; }
    }
    allocation a_e_6wqf9pp04ktd_afa47e79 {
        @Allocation { source = "e_6wqf9pp04ktd"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_6x6qzeydk3ny_b5f48eb7 {
        @Allocation { source = "e_6x6qzeydk3ny"; targetGlob = "src/webview/viewer/{data,load,levels,router}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_6c1d3072 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_88451103 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_1a393eb3 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_18d6be1a {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_6y25f3ddtarx_50dfdc2f {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_6y25f3ddtarx_c8ba2c8c {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_440a2d34 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_725640bd {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_9efa69f5 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_1f7de515 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_78e98478 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_3b331676 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_431940b4 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_1a9acde8 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_6y25f3ddtarx_d867d25e {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_e03e264a {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_94cdddc9 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_b03274fa {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_5ad94e61 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_3d9f753b {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_8153f92c {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_6y25f3ddtarx_12ac286d {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_6y25f3ddtarx_2bf5f6f0 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_5eda9a4d {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_c7063f60 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_193bc895 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_15225ad6 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_14c85b74 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_6c585e56 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_d1912758 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_91e6cf93 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_1fe9bb8f {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_0c5aa883 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_6y25f3ddtarx_14b7de24 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_6y25f3ddtarx_f870a033 {
        @Allocation { source = "e_6y25f3ddtarx"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_6y25f3ddtarx_c179b56a {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_6y25f3ddtarx_927ec3ec {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_6y25f3ddtarx_6a71686a {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_6y25f3ddtarx_2d07127a {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_6y25f3ddtarx_f431b52c {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_6yr0a7t96hkb_d0938b61 {
        @Allocation { source = "e_6yr0a7t96hkb"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_703hh7n6kn10_71ad71c9 {
        @Allocation { source = "e_703hh7n6kn10"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_703hh7n6kn10_ea056448 {
        @Allocation { source = "e_703hh7n6kn10"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_70x45d8xn00n_a74eae18 {
        @Allocation { source = "e_70x45d8xn00n"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_71bnqve778hh_bd2217df {
        @Allocation { source = "e_71bnqve778hh"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_71j37r628626_ba625221 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_71j37r628626_feda391b {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_71j37r628626_50571f54 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_71j37r628626_77b0ed7c {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_71j37r628626_9e21b89a {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_71j37r628626_5f9f519e {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_71j37r628626_67858fe5 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_71j37r628626_7e2509f1 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_71j37r628626_5bf660cb {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_71j37r628626_29bfab5a {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_71j37r628626_aa29d463 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_71j37r628626_497f03bb {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_71j37r628626_eb0bd847 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_71j37r628626_d6472b95 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_71j37r628626_9c35ca38 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_71j37r628626_1d9a701e {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_71j37r628626_55b2ad54 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_71j37r628626_dcc97c9a {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_71j37r628626_99d58584 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_71j37r628626_2962ba5a {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_71j37r628626_1fdbfcd8 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_71j37r628626_c3f91ab9 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_71j37r628626_c5fae75f {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_71j37r628626_4a847086 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_71j37r628626_6c1d3072 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_71j37r628626_88451103 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_71j37r628626_1a393eb3 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_71j37r628626_18d6be1a {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_71j37r628626_50dfdc2f {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_71j37r628626_c8ba2c8c {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_71j37r628626_440a2d34 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_71j37r628626_725640bd {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_71j37r628626_9efa69f5 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_71j37r628626_1f7de515 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_71j37r628626_78e98478 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_71j37r628626_3b331676 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_71j37r628626_431940b4 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_71j37r628626_1a9acde8 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_71j37r628626_d867d25e {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_71j37r628626_e03e264a {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_71j37r628626_94cdddc9 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_71j37r628626_b03274fa {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_71j37r628626_5ad94e61 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_71j37r628626_3d9f753b {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_71j37r628626_8153f92c {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_71j37r628626_12ac286d {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_71j37r628626_2bf5f6f0 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_71j37r628626_5eda9a4d {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_71j37r628626_c7063f60 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_71j37r628626_193bc895 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_71j37r628626_0c5aa883 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_71j37r628626_14b7de24 {
        @Allocation { source = "e_71j37r628626"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_71j37r628626_927ec3ec {
        @Allocation { source = "e_71j37r628626"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_71j37r628626_7f7dd286 {
        @Allocation { source = "e_71j37r628626"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_71j37r628626_c5e687bb {
        @Allocation { source = "e_71j37r628626"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_71j37r628626_6a71686a {
        @Allocation { source = "e_71j37r628626"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_71j37r628626_33944e61 {
        @Allocation { source = "e_71j37r628626"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_71j37r628626_d0938b61 {
        @Allocation { source = "e_71j37r628626"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_71j37r628626_bd2217df {
        @Allocation { source = "e_71j37r628626"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_71j37r628626_e9dd15f7 {
        @Allocation { source = "e_71j37r628626"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_71j37r628626_086e5475 {
        @Allocation { source = "e_71j37r628626"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_71j37r628626_22ec104d {
        @Allocation { source = "e_71j37r628626"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_71j37r628626_0c9b2a42 {
        @Allocation { source = "e_71j37r628626"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_71j37r628626_f1e6a419 {
        @Allocation { source = "e_71j37r628626"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_71j37r628626_afa47e79 {
        @Allocation { source = "e_71j37r628626"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_71j37r628626_a74eae18 {
        @Allocation { source = "e_71j37r628626"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_71j37r628626_2d07127a {
        @Allocation { source = "e_71j37r628626"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_71j37r628626_83c058c2 {
        @Allocation { source = "e_71j37r628626"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_71j37r628626_b6cfc0b1 {
        @Allocation { source = "e_71j37r628626"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_71j37r628626_8d2004e3 {
        @Allocation { source = "e_71j37r628626"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_71j37r628626_57019d4c {
        @Allocation { source = "e_71j37r628626"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_71j37r628626_2200f141 {
        @Allocation { source = "e_71j37r628626"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_71j37r628626_c1dcaef9 {
        @Allocation { source = "e_71j37r628626"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_71j37r628626_36f688bd {
        @Allocation { source = "e_71j37r628626"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_71kkbmdmhz4w_39515016 {
        @Allocation { source = "e_71kkbmdmhz4w"; target = "e_9jd9nkqb29r0"; targetPath = "crates/sysml-core/src/edit/kinds.rs"; targetSymbol = "crates::sysml-core::edit::kinds"; }
    }
    allocation a_e_71qff5n5sa46_95a615c6 {
        @Allocation { source = "e_71qff5n5sa46"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_749vaj9zscn6_81627248 {
        @Allocation { source = "e_749vaj9zscn6"; target = "e_npv5dk7b0r9j"; targetPath = "src/shared/edit/types.ts"; targetSymbol = "src/shared/edit/types"; }
    }
    allocation a_e_749vaj9zscn6_0dcdf246 {
        @Allocation { source = "e_749vaj9zscn6"; target = "e_wp32c53nzd4t"; targetPath = "src/shared/edit/hash.ts"; targetSymbol = "src/shared/edit/hash"; }
    }
    allocation a_e_77xcr608y055_ba625221 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_77xcr608y055_feda391b {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_77xcr608y055_50571f54 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_77xcr608y055_77b0ed7c {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_77xcr608y055_9e21b89a {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_77xcr608y055_5f9f519e {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_77xcr608y055_67858fe5 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_77xcr608y055_7e2509f1 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_77xcr608y055_5bf660cb {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_77xcr608y055_29bfab5a {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_77xcr608y055_aa29d463 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_77xcr608y055_497f03bb {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_77xcr608y055_eb0bd847 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_77xcr608y055_d6472b95 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_77xcr608y055_9c35ca38 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_77xcr608y055_1d9a701e {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_77xcr608y055_55b2ad54 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_77xcr608y055_dcc97c9a {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_77xcr608y055_99d58584 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_77xcr608y055_2962ba5a {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_77xcr608y055_1fdbfcd8 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_77xcr608y055_c3f91ab9 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_77xcr608y055_c5fae75f {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_77xcr608y055_4a847086 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_77xcr608y055_6c1d3072 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_77xcr608y055_88451103 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_77xcr608y055_1a393eb3 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_77xcr608y055_18d6be1a {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_77xcr608y055_50dfdc2f {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_77xcr608y055_c8ba2c8c {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_77xcr608y055_440a2d34 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_77xcr608y055_725640bd {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_77xcr608y055_9efa69f5 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_77xcr608y055_1f7de515 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_77xcr608y055_78e98478 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_77xcr608y055_3b331676 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_77xcr608y055_431940b4 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_77xcr608y055_1a9acde8 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_77xcr608y055_d867d25e {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_77xcr608y055_e03e264a {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_77xcr608y055_94cdddc9 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_77xcr608y055_b03274fa {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_77xcr608y055_5ad94e61 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_77xcr608y055_3d9f753b {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_77xcr608y055_d615ef63 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_77xcr608y055_0add69bf {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/requirements/{protocol,matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_77xcr608y055_8153f92c {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_77xcr608y055_12ac286d {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_77xcr608y055_2bf5f6f0 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_77xcr608y055_5eda9a4d {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_77xcr608y055_c7063f60 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_77xcr608y055_193bc895 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_77xcr608y055_0c5aa883 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_77xcr608y055_d2003e42 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_77xcr608y055_2b0281d7 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_77xcr608y055_14b7de24 {
        @Allocation { source = "e_77xcr608y055"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_77xcr608y055_927ec3ec {
        @Allocation { source = "e_77xcr608y055"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_77xcr608y055_7f7dd286 {
        @Allocation { source = "e_77xcr608y055"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_77xcr608y055_c5e687bb {
        @Allocation { source = "e_77xcr608y055"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_77xcr608y055_6a71686a {
        @Allocation { source = "e_77xcr608y055"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_77xcr608y055_33944e61 {
        @Allocation { source = "e_77xcr608y055"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_77xcr608y055_d0938b61 {
        @Allocation { source = "e_77xcr608y055"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_77xcr608y055_bd2217df {
        @Allocation { source = "e_77xcr608y055"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_77xcr608y055_e9dd15f7 {
        @Allocation { source = "e_77xcr608y055"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_77xcr608y055_086e5475 {
        @Allocation { source = "e_77xcr608y055"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_77xcr608y055_22ec104d {
        @Allocation { source = "e_77xcr608y055"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_77xcr608y055_0c9b2a42 {
        @Allocation { source = "e_77xcr608y055"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_77xcr608y055_f1e6a419 {
        @Allocation { source = "e_77xcr608y055"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_77xcr608y055_afa47e79 {
        @Allocation { source = "e_77xcr608y055"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_77xcr608y055_a74eae18 {
        @Allocation { source = "e_77xcr608y055"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_77xcr608y055_2d07127a {
        @Allocation { source = "e_77xcr608y055"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_77xcr608y055_83c058c2 {
        @Allocation { source = "e_77xcr608y055"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_77xcr608y055_b6cfc0b1 {
        @Allocation { source = "e_77xcr608y055"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_77xcr608y055_8d2004e3 {
        @Allocation { source = "e_77xcr608y055"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_77xcr608y055_57019d4c {
        @Allocation { source = "e_77xcr608y055"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_77xcr608y055_2200f141 {
        @Allocation { source = "e_77xcr608y055"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_77xcr608y055_c1dcaef9 {
        @Allocation { source = "e_77xcr608y055"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_77xcr608y055_36f688bd {
        @Allocation { source = "e_77xcr608y055"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_78860pq6gm28_c961fcc5 {
        @Allocation { source = "e_78860pq6gm28"; target = "e_zh2jj5cp6kdj"; targetPath = "crates/sysml-cli/src/diagram_check_cmd.rs"; targetSymbol = "crates::sysml-cli::diagram_check_cmd"; }
    }
    allocation a_e_7arjja028975_0bf9b9b2 {
        @Allocation { source = "e_7arjja028975"; target = "e_50467s94njg8"; targetPath = "src/webview/requirements/focus.ts"; targetSymbol = "src/webview/requirements/focus"; }
    }
    allocation a_e_7cpx8c4hmwgz_9e21b89a {
        @Allocation { source = "e_7cpx8c4hmwgz"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_7dcryx4w1xga_fbfff860 {
        @Allocation { source = "e_7dcryx4w1xga"; target = "e_apf5pk1t4mpq"; targetPath = "crates/sysml-core/src/edit/diagrams.rs"; targetSymbol = "crates::sysml-core::edit::diagrams"; }
    }
    allocation a_e_7f6t3fmbs10s_3c340600 {
        @Allocation { source = "e_7f6t3fmbs10s"; target = "e_1bprnrt2gpv9"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service"; }
    }
    allocation a_e_7hhx71wpkvar_5120e1d0 {
        @Allocation { source = "e_7hhx71wpkvar"; targetGlob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
    }
    allocation a_e_7jrw15m7r5mp_7b3dd0ce {
        @Allocation { source = "e_7jrw15m7r5mp"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_7jrw15m7r5mp_a24b5b6c {
        @Allocation { source = "e_7jrw15m7r5mp"; target = "e_ka29fy6bp0wd"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model"; }
    }
    allocation a_e_7qj7jes0pzaa_01bf45a1 {
        @Allocation { source = "e_7qj7jes0pzaa"; targetGlob = "crates/sysml-core/src/tools/{dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_7ryda5y6tnxe_aa52ffa0 {
        @Allocation { source = "e_7ryda5y6tnxe"; target = "e_jnweyka1zgqk"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_7sp4q8jensn5_012dc448 {
        @Allocation { source = "e_7sp4q8jensn5"; targetGlob = "crates/sysml-core/src/tools/{requirements_tools,requirements_model}.rs"; }
    }
    allocation a_e_7spwapcxanxf_7916ac38 {
        @Allocation { source = "e_7spwapcxanxf"; target = "e_3xzjtazas9rd"; targetPath = "src/webview/viewer/data.ts"; targetSymbol = "src/webview/viewer/data"; }
    }
    allocation a_e_7swc4wqq9gaq_e4805c0f {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_7swc4wqq9gaq_6c1d3072 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_88451103 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_1a393eb3 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_18d6be1a {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_7swc4wqq9gaq_50dfdc2f {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_7swc4wqq9gaq_c8ba2c8c {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_440a2d34 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_725640bd {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_9efa69f5 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_1f7de515 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_78e98478 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_3b331676 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_431940b4 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_1a9acde8 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_7swc4wqq9gaq_d867d25e {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_e03e264a {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_71ad71c9 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_f1bedda1 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_94cdddc9 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_b03274fa {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_5ad94e61 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_3d9f753b {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_8153f92c {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_7swc4wqq9gaq_12ac286d {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_7swc4wqq9gaq_2bf5f6f0 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_42d7999a {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_7swc4wqq9gaq_5eda9a4d {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_c7063f60 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_193bc895 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_15225ad6 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_14c85b74 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_6c585e56 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_d1912758 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_91e6cf93 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_1fe9bb8f {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_0c5aa883 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_7swc4wqq9gaq_14b7de24 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_7swc4wqq9gaq_f870a033 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_7swc4wqq9gaq_9a764048 {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_ddeff76a {
        @Allocation { source = "e_7swc4wqq9gaq"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_7swc4wqq9gaq_c179b56a {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_7swc4wqq9gaq_927ec3ec {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_7swc4wqq9gaq_95f2e2b0 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_7swc4wqq9gaq_6a71686a {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_7swc4wqq9gaq_ea056448 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_7swc4wqq9gaq_bdbc4b00 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_7swc4wqq9gaq_2d07127a {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_7swc4wqq9gaq_f431b52c {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_7swc4wqq9gaq_aa2cce7f {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_7w96g3mgfvmd_14b6b1b8 {
        @Allocation { source = "e_7w96g3mgfvmd"; target = "e_k1bss7m4a9a3"; targetPath = "src/requirements/markdown.ts"; targetSymbol = "src/requirements/markdown"; }
    }
    allocation a_e_7y48jrt2wdw6_96220ac2 {
        @Allocation { source = "e_7y48jrt2wdw6"; target = "e_srm347bm66r6"; targetPath = "src/webview/viewer/outline.ts"; targetSymbol = "src/webview/viewer/outline"; }
    }
    allocation a_e_7ymfa2z8p34h_ba625221 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_feda391b {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_50571f54 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_77b0ed7c {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_9e21b89a {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_5f9f519e {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_67858fe5 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_7e2509f1 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_5bf660cb {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_7ymfa2z8p34h_29bfab5a {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_7ymfa2z8p34h_aa29d463 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_7ymfa2z8p34h_497f03bb {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_7ymfa2z8p34h_eb0bd847 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_7ymfa2z8p34h_d6472b95 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_9c35ca38 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_1d9a701e {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_55b2ad54 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_dcc97c9a {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_99d58584 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_2962ba5a {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_1fdbfcd8 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_c3f91ab9 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_c5fae75f {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_4a847086 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_7ymfa2z8p34h_6c1d3072 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_88451103 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_1a393eb3 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_18d6be1a {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_7ymfa2z8p34h_50dfdc2f {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_7ymfa2z8p34h_c8ba2c8c {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_440a2d34 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_725640bd {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_9efa69f5 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_1f7de515 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_78e98478 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_3b331676 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_431940b4 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_1a9acde8 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_7ymfa2z8p34h_d867d25e {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_e03e264a {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_94cdddc9 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_b03274fa {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_5ad94e61 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_3d9f753b {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_8153f92c {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_7ymfa2z8p34h_12ac286d {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_7ymfa2z8p34h_2bf5f6f0 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_5eda9a4d {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_c7063f60 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_193bc895 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_7ymfa2z8p34h_0c5aa883 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_7ymfa2z8p34h_14b7de24 {
        @Allocation { source = "e_7ymfa2z8p34h"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_7ymfa2z8p34h_927ec3ec {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_7ymfa2z8p34h_7f7dd286 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_7ymfa2z8p34h_c5e687bb {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_7ymfa2z8p34h_6a71686a {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_7ymfa2z8p34h_33944e61 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_7ymfa2z8p34h_d0938b61 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_7ymfa2z8p34h_bd2217df {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_7ymfa2z8p34h_e9dd15f7 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_7ymfa2z8p34h_086e5475 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_7ymfa2z8p34h_22ec104d {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_7ymfa2z8p34h_0c9b2a42 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_7ymfa2z8p34h_f1e6a419 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_7ymfa2z8p34h_afa47e79 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_7ymfa2z8p34h_a74eae18 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_7ymfa2z8p34h_2d07127a {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_7ymfa2z8p34h_83c058c2 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_7ymfa2z8p34h_b6cfc0b1 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_7ymfa2z8p34h_8d2004e3 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_7ymfa2z8p34h_57019d4c {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_7ymfa2z8p34h_2200f141 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_7ymfa2z8p34h_c1dcaef9 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_7ymfa2z8p34h_36f688bd {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_7yvdcmwcds1p_ede49c6b {
        @Allocation { source = "e_7yvdcmwcds1p"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_7zqt3hxvgbvf_95a615c6 {
        @Allocation { source = "e_7zqt3hxvgbvf"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_81dfzak3t844_9a2bbe5e {
        @Allocation { source = "e_81dfzak3t844"; targetGlob = "src/webview/diagram/{tools,relations}.ts"; }
    }
    allocation a_e_81qcj378hq2b_7f7dd286 {
        @Allocation { source = "e_81qcj378hq2b"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_82zmj8ysfcsq_c88e4680 {
        @Allocation { source = "e_82zmj8ysfcsq"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_8670swp3ragw_927ec3ec {
        @Allocation { source = "e_8670swp3ragw"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_86a8wj48bqr4_b6cfc0b1 {
        @Allocation { source = "e_86a8wj48bqr4"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_86dpnj5nw2x7_8d2004e3 {
        @Allocation { source = "e_86dpnj5nw2x7"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_89a8z2240w7n_3379f538 {
        @Allocation { source = "e_89a8z2240w7n"; target = "e_nf1afpypygyn"; targetPath = "crates/sysml-core/src/diagram/migrate.rs"; targetSymbol = "crates::sysml-core::diagram::migrate"; }
    }
    allocation a_e_8ec87cq4ay2j_bf2590cc {
        @Allocation { source = "e_8ec87cq4ay2j"; target = "e_ctvbxdg5jah1"; targetPath = "src/webview/requirements/matrix-view.ts"; targetSymbol = "src/webview/requirements/matrix-view"; }
    }
    allocation a_e_8f67gfhjq2hn_eeeeec74 {
        @Allocation { source = "e_8f67gfhjq2hn"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_8fvp9rxjmm3p_27255b72 {
        @Allocation { source = "e_8fvp9rxjmm3p"; target = "e_cd19vcsb4q59"; targetPath = "crates/sysml-core/src/tools/mod.rs"; targetSymbol = "crates::sysml-core::tools"; }
    }
    allocation a_e_8hppgcnawrk4_7d3fcfbc {
        @Allocation { source = "e_8hppgcnawrk4"; target = "e_v5w8484hbsqs"; targetPath = "src/requirements/intent-guard.ts"; targetSymbol = "src/requirements/intent-guard"; }
    }
    allocation a_e_8jfdw4fz7yqy_67b53ad2 {
        @Allocation { source = "e_8jfdw4fz7yqy"; target = "e_wr83ecjds0be"; targetPath = "crates/sysml-core/src/diagram/groups.rs"; targetSymbol = "crates::sysml-core::diagram::groups"; }
    }
    allocation a_e_8kp70j87y0kj_d8869908 {
        @Allocation { source = "e_8kp70j87y0kj"; target = "e_4gnph3kw56c4"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands"; }
    }
    allocation a_e_8kp70j87y0kj_831a0b40 {
        @Allocation { source = "e_8kp70j87y0kj"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_8kpsy52m9afp_0add69bf {
        @Allocation { source = "e_8kpsy52m9afp"; targetGlob = "src/requirements/{protocol,matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_8mvbd0hh6255_dc100bdd {
        @Allocation { source = "e_8mvbd0hh6255"; target = "e_z4nvzsz9pswe"; targetPath = "crates/sysml-core/src/dependencies.rs"; targetSymbol = "crates::sysml-core::dependencies"; }
    }
    allocation a_e_8nv6mhgm8grg_f60f76b4 {
        @Allocation { source = "e_8nv6mhgm8grg"; target = "e_6fztgjacay5x"; targetPath = "src/client/project-options.ts"; targetSymbol = "src/client/project-options"; }
    }
    allocation a_e_8nv6mhgm8grg_1b7790db {
        @Allocation { source = "e_8nv6mhgm8grg"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_8phny1n51418_e854c1b0 {
        @Allocation { source = "e_8phny1n51418"; target = "e_7fwn8xba0m9v"; targetPath = "src/webview/markdown/preview.ts"; targetSymbol = "src/webview/markdown/preview"; }
    }
    allocation a_e_8pxa8n5zjf52_6c1d3072 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_88451103 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_1a393eb3 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_18d6be1a {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_8pxa8n5zjf52_50dfdc2f {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_8pxa8n5zjf52_c8ba2c8c {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_440a2d34 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_725640bd {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_9efa69f5 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_1f7de515 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_78e98478 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_3b331676 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_431940b4 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_1a9acde8 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_8pxa8n5zjf52_d867d25e {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_e03e264a {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_94cdddc9 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_b03274fa {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_5ad94e61 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_3d9f753b {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_d615ef63 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_0add69bf {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/requirements/{protocol,matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_8153f92c {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_8pxa8n5zjf52_12ac286d {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_8pxa8n5zjf52_2bf5f6f0 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_5eda9a4d {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_c7063f60 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_193bc895 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_0c5aa883 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_8pxa8n5zjf52_d2003e42 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_2b0281d7 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_8pxa8n5zjf52_14b7de24 {
        @Allocation { source = "e_8pxa8n5zjf52"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_8pxa8n5zjf52_927ec3ec {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_8pxa8n5zjf52_6a71686a {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_8pxa8n5zjf52_2d07127a {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_8q0ahemwm25t_c5b1f1a0 {
        @Allocation { source = "e_8q0ahemwm25t"; target = "e_r5xdqnk6k8xf"; targetPath = "src/mcp/tool-contract.ts"; targetSymbol = "src/mcp/tool-contract"; }
    }
    allocation a_e_8q97zsn8a02j_6a44af7a {
        @Allocation { source = "e_8q97zsn8a02j"; target = "e_685ex1rxa2bn"; targetPath = "src/webview/diagram/panels.ts"; targetSymbol = "src/webview/diagram/panels"; }
    }
    allocation a_e_8r916h7h40ew_cbea2f18 {
        @Allocation { source = "e_8r916h7h40ew"; target = "e_hnwa57np5eam"; targetPath = "src/skills/instructions.ts"; targetSymbol = "src/skills/instructions"; }
    }
    allocation a_e_8vr4a2y9qqgr_48c97aa8 {
        @Allocation { source = "e_8vr4a2y9qqgr"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_8w229w9ckwxq_f0620b7e {
        @Allocation { source = "e_8w229w9ckwxq"; target = "e_a8fm67h738pe"; targetPath = "src/diagram/build-diagrams.ts"; targetSymbol = "src/diagram/build-diagrams"; }
    }
    allocation a_e_8xwyhw5z3hkm_e4f516c0 {
        @Allocation { source = "e_8xwyhw5z3hkm"; target = "e_rhnx7bsdtncy"; targetPath = "src/mcp/bridge-core.ts"; targetSymbol = "src/mcp/bridge-core"; }
    }
    allocation a_e_904ytxdpyt10_36f688bd {
        @Allocation { source = "e_904ytxdpyt10"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_914m0yaavqnk_c5276123 {
        @Allocation { source = "e_914m0yaavqnk"; targetGlob = "scripts/{gallery-build,gallery-lib}.ts"; }
    }
    allocation a_e_95413wp6yffk_36cc9660 {
        @Allocation { source = "e_95413wp6yffk"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_95413wp6yffk_e4f73650 {
        @Allocation { source = "e_95413wp6yffk"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_95860g4eetpe_95a615c6 {
        @Allocation { source = "e_95860g4eetpe"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_95fds3k8r80g_01b31245 {
        @Allocation { source = "e_95fds3k8r80g"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_96rj9yp4tfdp_5bf660cb {
        @Allocation { source = "e_96rj9yp4tfdp"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_991mpr1c986h_ebe7c0e9 {
        @Allocation { source = "e_991mpr1c986h"; target = "e_998m6v3tkdpb"; targetPath = "crates/sysml-core/src/cache.rs"; targetSymbol = "crates::sysml-core::cache"; }
    }
    allocation a_e_9a0hz1e2e7d8_95a615c6 {
        @Allocation { source = "e_9a0hz1e2e7d8"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_9afqr161y11e_bf2590cc {
        @Allocation { source = "e_9afqr161y11e"; target = "e_ctvbxdg5jah1"; targetPath = "src/webview/requirements/matrix-view.ts"; targetSymbol = "src/webview/requirements/matrix-view"; }
    }
    allocation a_e_9b7f4cwgy77g_9efa69f5 {
        @Allocation { source = "e_9b7f4cwgy77g"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_9cmysxprzv69_6a71686a {
        @Allocation { source = "e_9cmysxprzv69"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_9f5mhpftpgmw_0f62d427 {
        @Allocation { source = "e_9f5mhpftpgmw"; target = "e_eb1wd2nbf8ts"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery"; }
    }
    allocation a_e_9gf6cgg1wk45_c7d24c6c {
        @Allocation { source = "e_9gf6cgg1wk45"; target = "e_jb198gr576e5"; targetPath = "crates/sysml-core/src/tools/write.rs"; targetSymbol = "crates::sysml-core::tools::write"; }
    }
    allocation a_e_9hb1jq492cb1_12ac286d {
        @Allocation { source = "e_9hb1jq492cb1"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_9ht39pe41zbj_bd2217df {
        @Allocation { source = "e_9ht39pe41zbj"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_9kcm1tfkn94f_ede49c6b {
        @Allocation { source = "e_9kcm1tfkn94f"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_9kfkfb7nsbqs_193bc895 {
        @Allocation { source = "e_9kfkfb7nsbqs"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_9mjpa671ykb1_95a615c6 {
        @Allocation { source = "e_9mjpa671ykb1"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_9pmf10dj49as_6da498b8 {
        @Allocation { source = "e_9pmf10dj49as"; target = "e_zt38ptfmnjzd"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior"; }
    }
    allocation a_e_9qj51dzvrwmy_650375c2 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_9qj51dzvrwmy_9b62c291 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_9qj51dzvrwmy_54365d82 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_9qj51dzvrwmy_5babf68c {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_9qj51dzvrwmy_a1bc1594 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_9qj51dzvrwmy_4a847086 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_9qj51dzvrwmy_6c1d3072 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_88451103 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_1a393eb3 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_18d6be1a {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_9qj51dzvrwmy_50dfdc2f {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_9qj51dzvrwmy_c8ba2c8c {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_440a2d34 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_725640bd {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_9efa69f5 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_1f7de515 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_78e98478 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_3b331676 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_431940b4 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_1a9acde8 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_9qj51dzvrwmy_d867d25e {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_e03e264a {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_94cdddc9 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_b03274fa {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_5ad94e61 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_3d9f753b {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_8153f92c {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_9qj51dzvrwmy_12ac286d {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_9qj51dzvrwmy_2bf5f6f0 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_5eda9a4d {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_c7063f60 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_193bc895 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_9qj51dzvrwmy_0c5aa883 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_9qj51dzvrwmy_14b7de24 {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_9qj51dzvrwmy_927ec3ec {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_9qj51dzvrwmy_6a71686a {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_9qj51dzvrwmy_d0938b61 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_9qj51dzvrwmy_bd2217df {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_9qj51dzvrwmy_54710faf {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_9qj51dzvrwmy_23108e47 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_9qj51dzvrwmy_f1e6a419 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_9qj51dzvrwmy_d068c893 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_9qj51dzvrwmy_afa47e79 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_9qj51dzvrwmy_2d07127a {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_9qj51dzvrwmy_83c058c2 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_9qj51dzvrwmy_ef4bacef {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_9qj51dzvrwmy_2200f141 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_9t9xwer85040_449d54ef {
        @Allocation { source = "e_9t9xwer85040"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_9tz1m54eph5q_78824290 {
        @Allocation { source = "e_9tz1m54eph5q"; target = "e_541t2wagzn4n"; targetPath = "src/dodaf/generate.ts"; targetSymbol = "src/dodaf/generate"; }
    }
    allocation a_e_9xw2p82x9k7q_429714ea {
        @Allocation { source = "e_9xw2p82x9k7q"; target = "e_rs2y14dyzzw4"; targetPath = "crates/sysml-core/src/tools/dodaf_checks.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_checks"; }
    }
    allocation a_e_9y55ab3rj41s_16877f8d {
        @Allocation { source = "e_9y55ab3rj41s"; target = "e_x1kqz122w55n"; targetPath = "crates/sysml-physical/src/tools.rs"; targetSymbol = "crates::sysml-physical::tools"; }
    }
    allocation a_e_a09yqn0mpa6w_997f018a {
        @Allocation { source = "e_a09yqn0mpa6w"; target = "e_3cegfnbtjj27"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_a1k02azj09m6_144b3e48 {
        @Allocation { source = "e_a1k02azj09m6"; target = "e_xp2y1fxjmv9z"; targetPath = "src/agent-integration.ts"; targetSymbol = "src/agent-integration"; }
    }
    allocation a_e_a2mtfs9yxwn9_94cdddc9 {
        @Allocation { source = "e_a2mtfs9yxwn9"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_a4n0d98n0p03_83c058c2 {
        @Allocation { source = "e_a4n0d98n0p03"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_a5rv76zxan7w_01af76a0 {
        @Allocation { source = "e_a5rv76zxan7w"; target = "e_14hsed15aje9"; targetPath = "src/diagram/style-commands.ts"; targetSymbol = "src/diagram/style-commands"; }
    }
    allocation a_e_a60wq2aq2hs0_c88e4680 {
        @Allocation { source = "e_a60wq2aq2hs0"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_a63wj1yvkbpx_d0938b61 {
        @Allocation { source = "e_a63wj1yvkbpx"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_a6eva9z59978_ba625221 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_a6eva9z59978_feda391b {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_a6eva9z59978_50571f54 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_a6eva9z59978_77b0ed7c {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_a6eva9z59978_9e21b89a {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_a6eva9z59978_5f9f519e {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_a6eva9z59978_67858fe5 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_a6eva9z59978_7e2509f1 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_a6eva9z59978_5bf660cb {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_a6eva9z59978_29bfab5a {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_a6eva9z59978_aa29d463 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_a6eva9z59978_497f03bb {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_a6eva9z59978_eb0bd847 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_a6eva9z59978_d6472b95 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_a6eva9z59978_9c35ca38 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_a6eva9z59978_1d9a701e {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_a6eva9z59978_55b2ad54 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_a6eva9z59978_dcc97c9a {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_a6eva9z59978_99d58584 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_a6eva9z59978_2962ba5a {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_a6eva9z59978_1fdbfcd8 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_a6eva9z59978_c3f91ab9 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_a6eva9z59978_c5fae75f {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_a6eva9z59978_4a847086 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_a6eva9z59978_6c1d3072 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_a6eva9z59978_88451103 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_a6eva9z59978_1a393eb3 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_a6eva9z59978_18d6be1a {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_a6eva9z59978_50dfdc2f {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_a6eva9z59978_c8ba2c8c {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_a6eva9z59978_440a2d34 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_a6eva9z59978_725640bd {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_a6eva9z59978_9efa69f5 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_a6eva9z59978_1f7de515 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_a6eva9z59978_78e98478 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_a6eva9z59978_3b331676 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_a6eva9z59978_431940b4 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_a6eva9z59978_1a9acde8 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_a6eva9z59978_d867d25e {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_a6eva9z59978_e03e264a {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_a6eva9z59978_94cdddc9 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_a6eva9z59978_b03274fa {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_a6eva9z59978_5ad94e61 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_a6eva9z59978_3d9f753b {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_a6eva9z59978_d615ef63 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_a6eva9z59978_0add69bf {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/requirements/{protocol,matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_a6eva9z59978_8153f92c {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_a6eva9z59978_12ac286d {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_a6eva9z59978_2bf5f6f0 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_a6eva9z59978_5eda9a4d {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_a6eva9z59978_c7063f60 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_a6eva9z59978_193bc895 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_a6eva9z59978_0c5aa883 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_a6eva9z59978_d2003e42 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_a6eva9z59978_2b0281d7 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_a6eva9z59978_14b7de24 {
        @Allocation { source = "e_a6eva9z59978"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_a6eva9z59978_927ec3ec {
        @Allocation { source = "e_a6eva9z59978"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_a6eva9z59978_7f7dd286 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_a6eva9z59978_c5e687bb {
        @Allocation { source = "e_a6eva9z59978"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_a6eva9z59978_6a71686a {
        @Allocation { source = "e_a6eva9z59978"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_a6eva9z59978_33944e61 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_a6eva9z59978_d0938b61 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_a6eva9z59978_bd2217df {
        @Allocation { source = "e_a6eva9z59978"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_a6eva9z59978_e9dd15f7 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_a6eva9z59978_086e5475 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_a6eva9z59978_22ec104d {
        @Allocation { source = "e_a6eva9z59978"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_a6eva9z59978_0c9b2a42 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_a6eva9z59978_f1e6a419 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_a6eva9z59978_afa47e79 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_a6eva9z59978_a74eae18 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_a6eva9z59978_2d07127a {
        @Allocation { source = "e_a6eva9z59978"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_a6eva9z59978_83c058c2 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_a6eva9z59978_b6cfc0b1 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_a6eva9z59978_8d2004e3 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_a6eva9z59978_57019d4c {
        @Allocation { source = "e_a6eva9z59978"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_a6eva9z59978_2200f141 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_a6eva9z59978_c1dcaef9 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_a6eva9z59978_36f688bd {
        @Allocation { source = "e_a6eva9z59978"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_a6qds76t697x_60dff636 {
        @Allocation { source = "e_a6qds76t697x"; target = "e_3n45jnpz5pt9"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools"; }
    }
    allocation a_e_a7cveny7bb31_aa2cce7f {
        @Allocation { source = "e_a7cveny7bb31"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_a9qkve4c4s9c_898e445c {
        @Allocation { source = "e_a9qkve4c4s9c"; target = "e_n91y45vbppez"; targetPath = "src/webview/diagram/focus.ts"; targetSymbol = "src/webview/diagram/focus"; }
    }
    allocation a_e_aapc84aq85w6_df24f020 {
        @Allocation { source = "e_aapc84aq85w6"; target = "e_a0p00a10wz72"; targetPath = "src/requirements/document-model.ts"; targetSymbol = "src/requirements/document-model"; }
    }
    allocation a_e_abdgvw11347s_650375c2 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_abdgvw11347s_9b62c291 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_abdgvw11347s_54365d82 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_abdgvw11347s_5babf68c {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_abdgvw11347s_a1bc1594 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_abdgvw11347s_ba625221 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_abdgvw11347s_feda391b {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_abdgvw11347s_50571f54 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_abdgvw11347s_77b0ed7c {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_abdgvw11347s_9e21b89a {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_abdgvw11347s_5f9f519e {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_abdgvw11347s_67858fe5 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_abdgvw11347s_7e2509f1 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_abdgvw11347s_5bf660cb {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_abdgvw11347s_29bfab5a {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_abdgvw11347s_aa29d463 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_abdgvw11347s_497f03bb {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_abdgvw11347s_eb0bd847 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_abdgvw11347s_d6472b95 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_abdgvw11347s_9c35ca38 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_abdgvw11347s_1d9a701e {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_abdgvw11347s_55b2ad54 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_abdgvw11347s_dcc97c9a {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_abdgvw11347s_99d58584 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_abdgvw11347s_2962ba5a {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_abdgvw11347s_1fdbfcd8 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_abdgvw11347s_c3f91ab9 {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_abdgvw11347s_c5fae75f {
        @Allocation { source = "e_abdgvw11347s"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_abdgvw11347s_7f7dd286 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_abdgvw11347s_c5e687bb {
        @Allocation { source = "e_abdgvw11347s"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_abdgvw11347s_33944e61 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_abdgvw11347s_e9dd15f7 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_abdgvw11347s_086e5475 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_abdgvw11347s_54710faf {
        @Allocation { source = "e_abdgvw11347s"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_abdgvw11347s_22ec104d {
        @Allocation { source = "e_abdgvw11347s"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_abdgvw11347s_23108e47 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_abdgvw11347s_0c9b2a42 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_abdgvw11347s_d068c893 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_abdgvw11347s_a74eae18 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_abdgvw11347s_b6cfc0b1 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_abdgvw11347s_ef4bacef {
        @Allocation { source = "e_abdgvw11347s"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_abdgvw11347s_8d2004e3 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_abdgvw11347s_57019d4c {
        @Allocation { source = "e_abdgvw11347s"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_abdgvw11347s_c1dcaef9 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_abdgvw11347s_36f688bd {
        @Allocation { source = "e_abdgvw11347s"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_ad3cedsfd9gw_65abfd6d {
        @Allocation { source = "e_ad3cedsfd9gw"; targetGlob = "src/webview/diagram/{view-input,reveal}.ts"; }
    }
    allocation a_e_ae94v4cj32mg_b6cfc0b1 {
        @Allocation { source = "e_ae94v4cj32mg"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_aej4v2gs3ng3_494f0f78 {
        @Allocation { source = "e_aej4v2gs3ng3"; target = "e_f10dxyek3atb"; targetPath = "src/diagram/group-commands.ts"; targetSymbol = "src/diagram/group-commands"; }
    }
    allocation a_e_af607myd5byx_c179b56a {
        @Allocation { source = "e_af607myd5byx"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_afm8qvjcdkrb_e4805c0f {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_afm8qvjcdkrb_6c1d3072 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_88451103 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_1a393eb3 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_18d6be1a {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_afm8qvjcdkrb_50dfdc2f {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_afm8qvjcdkrb_c8ba2c8c {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_440a2d34 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_725640bd {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_9efa69f5 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_1f7de515 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_78e98478 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_3b331676 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_431940b4 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_1a9acde8 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_afm8qvjcdkrb_d867d25e {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_e03e264a {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_71ad71c9 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_f1bedda1 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_94cdddc9 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_b03274fa {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_5ad94e61 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_3d9f753b {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_8153f92c {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_afm8qvjcdkrb_12ac286d {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_afm8qvjcdkrb_2bf5f6f0 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_42d7999a {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_afm8qvjcdkrb_5eda9a4d {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_c7063f60 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_193bc895 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_0c5aa883 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_afm8qvjcdkrb_14b7de24 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_afm8qvjcdkrb_9a764048 {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_ddeff76a {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_927ec3ec {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_afm8qvjcdkrb_95f2e2b0 {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_afm8qvjcdkrb_6a71686a {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_afm8qvjcdkrb_ea056448 {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_afm8qvjcdkrb_bdbc4b00 {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_afm8qvjcdkrb_2d07127a {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_afm8qvjcdkrb_aa2cce7f {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_afxajwe9tv9e_8c2605a6 {
        @Allocation { source = "e_afxajwe9tv9e"; target = "e_mxf1ymsy5t3c"; targetPath = "crates/sysml-core/src/edit/repair.rs"; targetSymbol = "crates::sysml-core::edit::repair"; }
    }
    allocation a_e_aj8mqvyj3wj6_e4805c0f {
        @Allocation { source = "e_aj8mqvyj3wj6"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_am66ycbn0fnv_f8ff985c {
        @Allocation { source = "e_am66ycbn0fnv"; target = "e_11jzhpqfbph4"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_am69abr45f89_50a52025 {
        @Allocation { source = "e_am69abr45f89"; target = "e_m5yd5rkqb3w7"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_avp47dqbqvrb_60dff636 {
        @Allocation { source = "e_avp47dqbqvrb"; target = "e_3n45jnpz5pt9"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools"; }
    }
    allocation a_e_axpnk9611xdx_3425f034 {
        @Allocation { source = "e_axpnk9611xdx"; target = "e_xz089hvwmx2w"; targetPath = "src/webview/diagram/bar.ts"; targetSymbol = "src/webview/diagram/bar"; }
    }
    allocation a_e_ayqkxrw17w4s_be345300 {
        @Allocation { source = "e_ayqkxrw17w4s"; target = "e_y1z7737gfk1g"; targetPath = "src/tree/create-relationship.ts"; targetSymbol = "src/tree/create-relationship"; }
    }
    allocation a_e_azg4vwbv8qny_0eb832d2 {
        @Allocation { source = "e_azg4vwbv8qny"; targetGlob = "src/{mcp-bridge,mcp/bridge-core,mcp/bridge-main}.ts"; }
    }
    allocation a_e_b0xmz72w5ery_927ec3ec {
        @Allocation { source = "e_b0xmz72w5ery"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_b3ae10m65taz_450237bc {
        @Allocation { source = "e_b3ae10m65taz"; target = "e_jqd5bs9svfa2"; targetPath = "src/diagram/edits.ts"; targetSymbol = "src/diagram/edits"; }
    }
    allocation a_e_b41p0fk0rqv3_9aeebe2c {
        @Allocation { source = "e_b41p0fk0rqv3"; target = "e_y7ec3vm4ja81"; targetPath = "src/dodaf/dodaf-tools.ts"; targetSymbol = "src/dodaf/dodaf-tools"; }
    }
    allocation a_e_b4v4d86z6gnw_eeeeec74 {
        @Allocation { source = "e_b4v4d86z6gnw"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_b5a7d98ef4dv_ba625221 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_feda391b {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_50571f54 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_77b0ed7c {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_9e21b89a {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_5f9f519e {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_67858fe5 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_7e2509f1 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_5bf660cb {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_b5a7d98ef4dv_29bfab5a {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_b5a7d98ef4dv_aa29d463 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_b5a7d98ef4dv_497f03bb {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_b5a7d98ef4dv_eb0bd847 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_b5a7d98ef4dv_d6472b95 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_9c35ca38 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_1d9a701e {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_55b2ad54 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_dcc97c9a {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_99d58584 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_2962ba5a {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_1fdbfcd8 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_c3f91ab9 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_c5fae75f {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_4a847086 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_b5a7d98ef4dv_e4805c0f {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_b5a7d98ef4dv_6c1d3072 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_88451103 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_1a393eb3 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_18d6be1a {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_b5a7d98ef4dv_50dfdc2f {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_b5a7d98ef4dv_c8ba2c8c {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_440a2d34 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_725640bd {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_9efa69f5 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_1f7de515 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_78e98478 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_3b331676 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_431940b4 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_1a9acde8 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_b5a7d98ef4dv_d867d25e {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_e03e264a {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_71ad71c9 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_f1bedda1 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_94cdddc9 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_b03274fa {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_5ad94e61 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_3d9f753b {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_8153f92c {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_b5a7d98ef4dv_12ac286d {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_b5a7d98ef4dv_2bf5f6f0 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_42d7999a {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_b5a7d98ef4dv_5eda9a4d {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_c7063f60 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_193bc895 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_0c5aa883 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_b5a7d98ef4dv_14b7de24 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_b5a7d98ef4dv_9a764048 {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_ddeff76a {
        @Allocation { source = "e_b5a7d98ef4dv"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_b5a7d98ef4dv_927ec3ec {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_b5a7d98ef4dv_7f7dd286 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_b5a7d98ef4dv_95f2e2b0 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_b5a7d98ef4dv_c5e687bb {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_b5a7d98ef4dv_6a71686a {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_b5a7d98ef4dv_33944e61 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_b5a7d98ef4dv_d0938b61 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_b5a7d98ef4dv_bd2217df {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_b5a7d98ef4dv_e9dd15f7 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_b5a7d98ef4dv_086e5475 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_b5a7d98ef4dv_22ec104d {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_b5a7d98ef4dv_0c9b2a42 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_b5a7d98ef4dv_f1e6a419 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_b5a7d98ef4dv_ea056448 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_b5a7d98ef4dv_afa47e79 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_b5a7d98ef4dv_bdbc4b00 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_b5a7d98ef4dv_a74eae18 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_b5a7d98ef4dv_2d07127a {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_b5a7d98ef4dv_83c058c2 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_b5a7d98ef4dv_b6cfc0b1 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_b5a7d98ef4dv_8d2004e3 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_b5a7d98ef4dv_57019d4c {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_b5a7d98ef4dv_2200f141 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_b5a7d98ef4dv_c1dcaef9 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_b5a7d98ef4dv_36f688bd {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_b5a7d98ef4dv_aa2cce7f {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_b64d5hc79naw_1b2b20b8 {
        @Allocation { source = "e_b64d5hc79naw"; target = "e_6dde7ykeg7th"; targetPath = "src/tree/symbols.ts"; targetSymbol = "src/tree/symbols"; }
    }
    allocation a_e_b6n26pav75pe_0cad20bf {
        @Allocation { source = "e_b6n26pav75pe"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_b8d601g5sejv_05360ca0 {
        @Allocation { source = "e_b8d601g5sejv"; target = "e_4an0jvn40ear"; targetPath = "src/webview/viewer/view.ts"; targetSymbol = "src/webview/viewer/view"; }
    }
    allocation a_e_b8g0mbnqpj04_c2d5c868 {
        @Allocation { source = "e_b8g0mbnqpj04"; target = "e_djmbn0vwk5zm"; targetPath = "src/webview/requirements/configurations-view.ts"; targetSymbol = "src/webview/requirements/configurations-view"; }
    }
    allocation a_e_bbs4yx17d44r_ba625221 {
        @Allocation { source = "e_bbs4yx17d44r"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_bbs4yx17d44r_c1dcaef9 {
        @Allocation { source = "e_bbs4yx17d44r"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_bcstbv0ycnf7_66afb98b {
        @Allocation { source = "e_bcstbv0ycnf7"; targetGlob = "src/diagram/{style,visibility}.ts"; }
    }
    allocation a_e_be2dewnx83a4_2200f141 {
        @Allocation { source = "e_be2dewnx83a4"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_bg88rty7bt30_c1a7b9aa {
        @Allocation { source = "e_bg88rty7bt30"; target = "e_cntv0cxny6c5"; targetPath = "crates/sysml-core/src/ids/mod.rs"; targetSymbol = "crates::sysml-core::ids"; }
    }
    allocation a_e_bggpk9krv2qe_43b030e2 {
        @Allocation { source = "e_bggpk9krv2qe"; target = "e_anndbgt2sx4j"; targetPath = "crates/sysml-core/src/diagram/mod.rs"; targetSymbol = "crates::sysml-core::diagram"; }
    }
    allocation a_e_bhd4n526qpmp_57019d4c {
        @Allocation { source = "e_bhd4n526qpmp"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_bkqzrjv0ga7p_088e46d2 {
        @Allocation { source = "e_bkqzrjv0ga7p"; targetGlob = "src/diagram/{palette,authoring}.ts"; }
    }
    allocation a_e_bkrwn2aj3ysm_67b53ad2 {
        @Allocation { source = "e_bkrwn2aj3ysm"; target = "e_wr83ecjds0be"; targetPath = "crates/sysml-core/src/diagram/groups.rs"; targetSymbol = "crates::sysml-core::diagram::groups"; }
    }
    allocation a_e_bn2zeq2y42h3_7e2509f1 {
        @Allocation { source = "e_bn2zeq2y42h3"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_bqvjns9evjzt_3c340600 {
        @Allocation { source = "e_bqvjns9evjzt"; target = "e_1bprnrt2gpv9"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service"; }
    }
    allocation a_e_bwccebvtj59a_927ec3ec {
        @Allocation { source = "e_bwccebvtj59a"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_bwhv06s7tsgv_c5fae75f {
        @Allocation { source = "e_bwhv06s7tsgv"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_bxdy33wefrqy_0c9b2a42 {
        @Allocation { source = "e_bxdy33wefrqy"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_bxsypkqa3rs1_5eda9a4d {
        @Allocation { source = "e_bxsypkqa3rs1"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_bxx5yap4sdde_9b237314 {
        @Allocation { source = "e_bxx5yap4sdde"; target = "e_mf88msr71y9e"; targetPath = "crates/sysml-core/src/edit/use_case.rs"; targetSymbol = "crates::sysml-core::edit::use_case"; }
    }
    allocation a_e_bygjs6ymn1ky_e4f73650 {
        @Allocation { source = "e_bygjs6ymn1ky"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_bzg26hrnnnzk_91ea50b7 {
        @Allocation { source = "e_bzg26hrnnnzk"; target = "e_fns4z3fjy4zr"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs"; }
    }
    allocation a_e_c0vtm7wg2g0w_36f688bd {
        @Allocation { source = "e_c0vtm7wg2g0w"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_c12kgpw3jt7b_ef4bacef {
        @Allocation { source = "e_c12kgpw3jt7b"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_c18js3syghps_23108e47 {
        @Allocation { source = "e_c18js3syghps"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_c1n5wqqgkbt6_630ef015 {
        @Allocation { source = "e_c1n5wqqgkbt6"; targetGlob = "src/webview/diagram/{auto-layout,layout-score}.ts"; }
    }
    allocation a_e_c23thq0v1gpd_4a847086 {
        @Allocation { source = "e_c23thq0v1gpd"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_c2f9qkw2emm7_7aa43682 {
        @Allocation { source = "e_c2f9qkw2emm7"; target = "e_npbgpwrn8v8d"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_c2s25pcasbm6_af300fb0 {
        @Allocation { source = "e_c2s25pcasbm6"; target = "e_4kfwm54djaq3"; targetPath = "src/diagram/connections.ts"; targetSymbol = "src/diagram/connections"; }
    }
    allocation a_e_c4nd5beqchsy_36f688bd {
        @Allocation { source = "e_c4nd5beqchsy"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_c4xx2wrd6bh5_95a615c6 {
        @Allocation { source = "e_c4xx2wrd6bh5"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_c50mm9hsjhgr_6da498b8 {
        @Allocation { source = "e_c50mm9hsjhgr"; target = "e_zt38ptfmnjzd"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior"; }
    }
    allocation a_e_c7acgpe23rm1_dd7e97dc {
        @Allocation { source = "e_c7acgpe23rm1"; target = "e_amwjwzdbgx67"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename"; }
    }
    allocation a_e_c8w5ffdnf6n3_0c9b2a42 {
        @Allocation { source = "e_c8w5ffdnf6n3"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_c9wvbkg2ecay_108b84fd {
        @Allocation { source = "e_c9wvbkg2ecay"; target = "e_xsnbq1d6qx8c"; targetPath = "crates/sysml-ls/src/hub.rs"; targetSymbol = "crates::sysml-ls::hub"; }
    }
    allocation a_e_cbtmc2ftj17d_83c058c2 {
        @Allocation { source = "e_cbtmc2ftj17d"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_cbwcv15sr42d_0bfaaa41 {
        @Allocation { source = "e_cbwcv15sr42d"; target = "e_12v9xd00e4qr"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_ccevt581r4eg_3483ad36 {
        @Allocation { source = "e_ccevt581r4eg"; target = "e_cwrjc61919v7"; targetPath = "src/client/documents-index.ts"; targetSymbol = "src/client/documents-index"; }
    }
    allocation a_e_ccevt581r4eg_ed1dd434 {
        @Allocation { source = "e_ccevt581r4eg"; target = "e_wkgtg5ej9key"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
    }
    allocation a_e_cch7s5p0tpr1_7aa43682 {
        @Allocation { source = "e_cch7s5p0tpr1"; target = "e_npbgpwrn8v8d"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_cdqbrtd7ke1p_aa29d463 {
        @Allocation { source = "e_cdqbrtd7ke1p"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_ceg7s07y29s9_f5717984 {
        @Allocation { source = "e_ceg7s07y29s9"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_cgnvrr4swzkp_c10c6d61 {
        @Allocation { source = "e_cgnvrr4swzkp"; targetGlob = "src/markdown/{plugin,preview}.ts"; }
    }
    allocation a_e_cjqj96pzvt8c_54710faf {
        @Allocation { source = "e_cjqj96pzvt8c"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_cjrw4b1w1vg1_83c058c2 {
        @Allocation { source = "e_cjrw4b1w1vg1"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_ck3qpzxm46ng_b0b8b5ea {
        @Allocation { source = "e_ck3qpzxm46ng"; target = "e_9s1zg2addbkv"; targetPath = "crates/sysml-core/src/tools/package_tools.rs"; targetSymbol = "crates::sysml-core::tools::package_tools"; }
    }
    allocation a_e_ckysy0wh4s39_ba8762e0 {
        @Allocation { source = "e_ckysy0wh4s39"; target = "e_1g45yqwrhh56"; targetPath = "src/tree/templates.ts"; targetSymbol = "src/tree/templates"; }
    }
    allocation a_e_cphmxt8s3r3n_ba625221 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_feda391b {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_50571f54 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_77b0ed7c {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_9e21b89a {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_5f9f519e {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_67858fe5 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_7e2509f1 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_5bf660cb {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_cphmxt8s3r3n_29bfab5a {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_cphmxt8s3r3n_aa29d463 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_cphmxt8s3r3n_497f03bb {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_cphmxt8s3r3n_eb0bd847 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_cphmxt8s3r3n_d6472b95 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_9c35ca38 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_1d9a701e {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_55b2ad54 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_dcc97c9a {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_99d58584 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_2962ba5a {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_1fdbfcd8 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_c3f91ab9 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_c5fae75f {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_4a847086 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_cphmxt8s3r3n_6c1d3072 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_88451103 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_1a393eb3 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_18d6be1a {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_cphmxt8s3r3n_50dfdc2f {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_cphmxt8s3r3n_c8ba2c8c {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_440a2d34 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_725640bd {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_9efa69f5 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_1f7de515 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_78e98478 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_3b331676 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_431940b4 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_1a9acde8 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_cphmxt8s3r3n_d867d25e {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_e03e264a {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_94cdddc9 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_b03274fa {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_5ad94e61 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_3d9f753b {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_8153f92c {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_cphmxt8s3r3n_12ac286d {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_cphmxt8s3r3n_2bf5f6f0 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_5eda9a4d {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_c7063f60 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_193bc895 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_15225ad6 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_14c85b74 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_6c585e56 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_d1912758 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_91e6cf93 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_1fe9bb8f {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_cphmxt8s3r3n_0c5aa883 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_cphmxt8s3r3n_14b7de24 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_cphmxt8s3r3n_f870a033 {
        @Allocation { source = "e_cphmxt8s3r3n"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_cphmxt8s3r3n_c179b56a {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_cphmxt8s3r3n_927ec3ec {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_cphmxt8s3r3n_7f7dd286 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_cphmxt8s3r3n_c5e687bb {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_cphmxt8s3r3n_6a71686a {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_cphmxt8s3r3n_33944e61 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_cphmxt8s3r3n_d0938b61 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_cphmxt8s3r3n_bd2217df {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_cphmxt8s3r3n_e9dd15f7 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_cphmxt8s3r3n_086e5475 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_cphmxt8s3r3n_22ec104d {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_cphmxt8s3r3n_0c9b2a42 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_cphmxt8s3r3n_f1e6a419 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_cphmxt8s3r3n_afa47e79 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_cphmxt8s3r3n_a74eae18 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_cphmxt8s3r3n_2d07127a {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_cphmxt8s3r3n_83c058c2 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_cphmxt8s3r3n_b6cfc0b1 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_cphmxt8s3r3n_8d2004e3 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_cphmxt8s3r3n_f431b52c {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_cphmxt8s3r3n_57019d4c {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_cphmxt8s3r3n_2200f141 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_cphmxt8s3r3n_c1dcaef9 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_cphmxt8s3r3n_36f688bd {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_cr7kff4h89gh_f1bedda1 {
        @Allocation { source = "e_cr7kff4h89gh"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_crrjm4n8kj8t_f536fde8 {
        @Allocation { source = "e_crrjm4n8kj8t"; target = "e_rqce1q55v39a"; targetPath = "src/model-service/kinds.ts"; targetSymbol = "src/model-service/kinds"; }
    }
    allocation a_e_ct6e58tw5920_10cf1b14 {
        @Allocation { source = "e_ct6e58tw5920"; target = "e_6a3k19kk42a2"; targetPath = "src/shared/diagram-format.ts"; targetSymbol = "src/shared/diagram-format"; }
    }
    allocation a_e_cxxq3q0zx2vh_a07310ca {
        @Allocation { source = "e_cxxq3q0zx2vh"; target = "e_t7a9nrbwv02c"; targetPath = "src/shared/edit/expression.ts"; targetSymbol = "src/shared/edit/expression"; }
    }
    allocation a_e_cy25wab0g9bt_fe4f1a35 {
        @Allocation { source = "e_cy25wab0g9bt"; targetGlob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
    }
    allocation a_e_czrfhz02h651_086e5475 {
        @Allocation { source = "e_czrfhz02h651"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_d1ssrpw91w1k_f8369230 {
        @Allocation { source = "e_d1ssrpw91w1k"; target = "e_gvvfx6srgavh"; targetPath = "src/webview/diagram/layout-strategies.ts"; targetSymbol = "src/webview/diagram/layout-strategies"; }
    }
    allocation a_e_d23bys8z4xk0_78e98478 {
        @Allocation { source = "e_d23bys8z4xk0"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_d2wddqtk6sr7_c49636c9 {
        @Allocation { source = "e_d2wddqtk6sr7"; target = "e_hftn95r5mbd9"; targetPath = "crates/sysml-cli/src/check_cmd.rs"; targetSymbol = "crates::sysml-cli::check_cmd"; }
    }
    allocation a_e_daat0ekpyvx4_33944e61 {
        @Allocation { source = "e_daat0ekpyvx4"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_dc935sx1pvc1_f5717984 {
        @Allocation { source = "e_dc935sx1pvc1"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_dcsrn7z9ygr2_a2b74fb0 {
        @Allocation { source = "e_dcsrn7z9ygr2"; targetGlob = "src/webview/diagram/{interaction,scene}.ts"; }
    }
    allocation a_e_dddb3wbtd4xe_ef4bacef {
        @Allocation { source = "e_dddb3wbtd4xe"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_de3zw8c7p55v_3abd84b2 {
        @Allocation { source = "e_de3zw8c7p55v"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_dfxnb3s17k7x_8731748e {
        @Allocation { source = "e_dfxnb3s17k7x"; target = "e_b74h28h2xazz"; targetPath = "crates/sysml-core/src/edit/refscan.rs"; targetSymbol = "crates::sysml-core::edit::refscan"; }
    }
    allocation a_e_dgcm7ehc72kv_424921a1 {
        @Allocation { source = "e_dgcm7ehc72kv"; target = "e_rq090xmvq47d"; targetPath = "crates/sysml-cli/src/index_cmd.rs"; targetSymbol = "crates::sysml-cli::index_cmd"; }
    }
    allocation a_e_dh4675eamtwc_d59a003c {
        @Allocation { source = "e_dh4675eamtwc"; target = "e_hfzkppyaq72r"; targetPath = "src/webview/viewer/load.ts"; targetSymbol = "src/webview/viewer/load"; }
    }
    allocation a_e_djbrq73k976t_f17a3c0a {
        @Allocation { source = "e_djbrq73k976t"; target = "e_xa7ej98gffhh"; targetPath = "crates/sysml-core/src/model/mod.rs"; targetSymbol = "crates::sysml-core::model"; }
    }
    allocation a_e_djr5cev28twp_54710faf {
        @Allocation { source = "e_djr5cev28twp"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_dnzde3msh3a4_59a1a304 {
        @Allocation { source = "e_dnzde3msh3a4"; targetGlob = "src/{agent-channels,agent-integration}.ts"; }
    }
    allocation a_e_dp83yeney2rp_01b31245 {
        @Allocation { source = "e_dp83yeney2rp"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_dp83yeney2rp_7c4f4940 {
        @Allocation { source = "e_dp83yeney2rp"; targetGlob = "scripts/{check-vsix,gallery-viewer,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_dp83yeney2rp_1c5ea0a9 {
        @Allocation { source = "e_dp83yeney2rp"; targetGlob = "scripts/{install,test-install}.sh"; }
    }
    allocation a_e_dp83yeney2rp_f8ff985c {
        @Allocation { source = "e_dp83yeney2rp"; target = "e_11jzhpqfbph4"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_dp83yeney2rp_d433052b {
        @Allocation { source = "e_dp83yeney2rp"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_dp83yeney2rp_0340494b {
        @Allocation { source = "e_dp83yeney2rp"; target = "e_ysc2nfmhfaas"; targetPath = "scripts/dev.sh"; targetSymbol = "scripts/dev.sh"; }
    }
    allocation a_e_dpckm21hrnk7_f5717984 {
        @Allocation { source = "e_dpckm21hrnk7"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_dpwp2jeen5fq_5ca22c4d {
        @Allocation { source = "e_dpwp2jeen5fq"; targetGlob = "crates/sysml-core/src/tools/{dodaf_gen,dodaf_checks}.rs"; }
    }
    allocation a_e_dq3b9x3bfq6j_e03eb38e {
        @Allocation { source = "e_dq3b9x3bfq6j"; target = "e_50g44j7f87ve"; targetPath = "src/shared/model/types.ts"; targetSymbol = "src/shared/model/types"; }
    }
    allocation a_e_dq3b9x3bfq6j_4b6d5a08 {
        @Allocation { source = "e_dq3b9x3bfq6j"; target = "e_zhvmxxzxtj9d"; targetPath = "src/shared/model/reader.ts"; targetSymbol = "src/shared/model/reader"; }
    }
    allocation a_e_dq3b9x3bfq6j_6e7037e0 {
        @Allocation { source = "e_dq3b9x3bfq6j"; target = "e_znw8ccx9b898"; targetPath = "src/shared/model/library-uri.ts"; targetSymbol = "src/shared/model/library-uri"; }
    }
    allocation a_e_dq3m3pbjv7zh_00ae5db8 {
        @Allocation { source = "e_dq3m3pbjv7zh"; target = "e_hzh9gwnke9dy"; targetPath = "src/model-service/undo.ts"; targetSymbol = "src/model-service/undo"; }
    }
    allocation a_e_dq3m3pbjv7zh_f5717984 {
        @Allocation { source = "e_dq3m3pbjv7zh"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_dqw7hxd6kct2_3b6e5636 {
        @Allocation { source = "e_dqw7hxd6kct2"; target = "e_d077c5pnpqn4"; targetPath = "crates/sysml-core/src/tools/requirements_model.rs"; targetSymbol = "crates::sysml-core::tools::requirements_model"; }
    }
    allocation a_e_dtd4dak1tejs_c5e687bb {
        @Allocation { source = "e_dtd4dak1tejs"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_dw0c8g6w6cdn_23108e47 {
        @Allocation { source = "e_dw0c8g6w6cdn"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_dxc00svfct2f_ef4bacef {
        @Allocation { source = "e_dxc00svfct2f"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_dy67wy7haqzp_29bfab5a {
        @Allocation { source = "e_dy67wy7haqzp"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_dy801fcyqtaj_c179b56a {
        @Allocation { source = "e_dy801fcyqtaj"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_dyx4ygn57gbr_d8869908 {
        @Allocation { source = "e_dyx4ygn57gbr"; target = "e_4gnph3kw56c4"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands"; }
    }
    allocation a_e_dyx4ygn57gbr_831a0b40 {
        @Allocation { source = "e_dyx4ygn57gbr"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_dzz551n0jnvr_e4f73650 {
        @Allocation { source = "e_dzz551n0jnvr"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_e0qt8q7tc3xc_f17a3c0a {
        @Allocation { source = "e_e0qt8q7tc3xc"; target = "e_xa7ej98gffhh"; targetPath = "crates/sysml-core/src/model/mod.rs"; targetSymbol = "crates::sysml-core::model"; }
    }
    allocation a_e_e5e62fx37dj7_8108a746 {
        @Allocation { source = "e_e5e62fx37dj7"; target = "e_30ka988y3yth"; targetPath = "crates/sysml-core/src/tools/schema.rs"; targetSymbol = "crates::sysml-core::tools::schema"; }
    }
    allocation a_e_e5fh77rkjekp_6a053320 {
        @Allocation { source = "e_e5fh77rkjekp"; target = "e_e1kdth1psybq"; targetPath = "src/webview/diagram/tools.ts"; targetSymbol = "src/webview/diagram/tools"; }
    }
    allocation a_e_e69rc8ftj7at_67b53ad2 {
        @Allocation { source = "e_e69rc8ftj7at"; target = "e_wr83ecjds0be"; targetPath = "crates/sysml-core/src/diagram/groups.rs"; targetSymbol = "crates::sysml-core::diagram::groups"; }
    }
    allocation a_e_e7jn8wsj209k_6c1d3072 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_88451103 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_1a393eb3 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_18d6be1a {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_e7jn8wsj209k_50dfdc2f {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_e7jn8wsj209k_c8ba2c8c {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_440a2d34 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_725640bd {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_9efa69f5 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_1f7de515 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_78e98478 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_3b331676 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_431940b4 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_1a9acde8 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_e7jn8wsj209k_d867d25e {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_e03e264a {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_94cdddc9 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_b03274fa {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_5ad94e61 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_3d9f753b {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_8153f92c {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_e7jn8wsj209k_12ac286d {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_e7jn8wsj209k_2bf5f6f0 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_5eda9a4d {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_c7063f60 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_193bc895 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_15225ad6 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_14c85b74 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_6c585e56 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_d1912758 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_91e6cf93 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_1fe9bb8f {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_0c5aa883 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_e7jn8wsj209k_14b7de24 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_e7jn8wsj209k_f870a033 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_e7jn8wsj209k_c179b56a {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_e7jn8wsj209k_927ec3ec {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_e7jn8wsj209k_6a71686a {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_e7jn8wsj209k_2d07127a {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_e7jn8wsj209k_f431b52c {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_e9q0zdwwdrk3_ac3b923a {
        @Allocation { source = "e_e9q0zdwwdrk3"; target = "e_zcsv7wy83kpm"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools"; }
    }
    allocation a_e_e9xrpjgx3tpy_61a7cffc {
        @Allocation { source = "e_e9xrpjgx3tpy"; target = "e_64k1wpq1yfz8"; targetPath = "src/shared/terminator.ts"; targetSymbol = "src/shared/terminator"; }
    }
    allocation a_e_ebb8967y4np0_927ec3ec {
        @Allocation { source = "e_ebb8967y4np0"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_ebxwew7hn2ab_22ec104d {
        @Allocation { source = "e_ebxwew7hn2ab"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_ec0yn8dr4wbf_e7d95ca0 {
        @Allocation { source = "e_ec0yn8dr4wbf"; target = "e_e8f3p4cnq630"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements"; }
    }
    allocation a_e_ec8qchtdmy8p_a74eae18 {
        @Allocation { source = "e_ec8qchtdmy8p"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_ecbp4w26jrhh_83c058c2 {
        @Allocation { source = "e_ecbp4w26jrhh"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_ed6jt7s0ghsk_ba625221 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_feda391b {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_50571f54 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_77b0ed7c {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_9e21b89a {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_5f9f519e {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_67858fe5 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_7e2509f1 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_5bf660cb {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_29bfab5a {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_aa29d463 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_497f03bb {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_eb0bd847 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_d6472b95 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_9c35ca38 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_1d9a701e {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_55b2ad54 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_dcc97c9a {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_99d58584 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_2962ba5a {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_1fdbfcd8 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_c3f91ab9 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_c5fae75f {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_4a847086 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_ed6jt7s0ghsk_6c1d3072 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_88451103 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_1a393eb3 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_18d6be1a {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_50dfdc2f {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_c8ba2c8c {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_440a2d34 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_725640bd {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_9efa69f5 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_1f7de515 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_78e98478 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_3b331676 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_431940b4 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_1a9acde8 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_d867d25e {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_e03e264a {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_94cdddc9 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_b03274fa {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_5ad94e61 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_3d9f753b {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_8153f92c {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_12ac286d {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_2bf5f6f0 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_5eda9a4d {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_c7063f60 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_193bc895 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_ed6jt7s0ghsk_0c5aa883 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_14b7de24 {
        @Allocation { source = "e_ed6jt7s0ghsk"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_ed6jt7s0ghsk_927ec3ec {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_ed6jt7s0ghsk_7f7dd286 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_ed6jt7s0ghsk_c5e687bb {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_ed6jt7s0ghsk_6a71686a {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_ed6jt7s0ghsk_33944e61 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_ed6jt7s0ghsk_d0938b61 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_ed6jt7s0ghsk_bd2217df {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_ed6jt7s0ghsk_e9dd15f7 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_ed6jt7s0ghsk_086e5475 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_ed6jt7s0ghsk_22ec104d {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_ed6jt7s0ghsk_0c9b2a42 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_ed6jt7s0ghsk_f1e6a419 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_ed6jt7s0ghsk_afa47e79 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_ed6jt7s0ghsk_a74eae18 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_ed6jt7s0ghsk_2d07127a {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_ed6jt7s0ghsk_83c058c2 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_ed6jt7s0ghsk_b6cfc0b1 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_ed6jt7s0ghsk_8d2004e3 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_ed6jt7s0ghsk_57019d4c {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_ed6jt7s0ghsk_2200f141 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_ed6jt7s0ghsk_c1dcaef9 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_ed6jt7s0ghsk_36f688bd {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_eedm4es7fk22_8f134284 {
        @Allocation { source = "e_eedm4es7fk22"; target = "e_m6szwmbcprge"; targetPath = "src/client/reverse-requests.ts"; targetSymbol = "src/client/reverse-requests"; }
    }
    allocation a_e_eedm4es7fk22_1b7790db {
        @Allocation { source = "e_eedm4es7fk22"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_eedxhpn9c2am_ede49c6b {
        @Allocation { source = "e_eedxhpn9c2am"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_eggzq21p114y_cdcec2f8 {
        @Allocation { source = "e_eggzq21p114y"; target = "e_bpcsttv86e66"; targetPath = "src/mcp/server-controller.ts"; targetSymbol = "src/mcp/server-controller"; }
    }
    allocation a_e_eghymh6xmtw5_d15e20b0 {
        @Allocation { source = "e_eghymh6xmtw5"; target = "e_9s402kqcab52"; targetPath = "src/webview/shared/announce.ts"; targetSymbol = "src/webview/shared/announce"; }
    }
    allocation a_e_ekka47hpnbg3_83c058c2 {
        @Allocation { source = "e_ekka47hpnbg3"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_ekydsgjry8yg_ec90a8ea {
        @Allocation { source = "e_ekydsgjry8yg"; targetGlob = "scripts/{gallery-add,gallery-build,gallery-lib,viewer-data}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_ba625221 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_feda391b {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_50571f54 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_77b0ed7c {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_9e21b89a {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_5f9f519e {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_67858fe5 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_7e2509f1 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_5bf660cb {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_em88jxrxpmvh_29bfab5a {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_em88jxrxpmvh_aa29d463 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_em88jxrxpmvh_497f03bb {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_em88jxrxpmvh_eb0bd847 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_em88jxrxpmvh_d6472b95 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_9c35ca38 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_1d9a701e {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_55b2ad54 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_dcc97c9a {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_99d58584 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_2962ba5a {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_1fdbfcd8 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_c3f91ab9 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_c5fae75f {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_4a847086 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_em88jxrxpmvh_6c1d3072 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_88451103 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_1a393eb3 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_18d6be1a {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_em88jxrxpmvh_50dfdc2f {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_em88jxrxpmvh_c8ba2c8c {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_440a2d34 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_725640bd {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_9efa69f5 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_1f7de515 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_78e98478 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_3b331676 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_431940b4 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_1a9acde8 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_em88jxrxpmvh_d867d25e {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_e03e264a {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_94cdddc9 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_b03274fa {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_5ad94e61 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_3d9f753b {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_8153f92c {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_em88jxrxpmvh_12ac286d {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_em88jxrxpmvh_2bf5f6f0 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_5eda9a4d {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_c7063f60 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_193bc895 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_em88jxrxpmvh_0c5aa883 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_em88jxrxpmvh_14b7de24 {
        @Allocation { source = "e_em88jxrxpmvh"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_em88jxrxpmvh_927ec3ec {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_em88jxrxpmvh_7f7dd286 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_em88jxrxpmvh_c5e687bb {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_em88jxrxpmvh_6a71686a {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_em88jxrxpmvh_33944e61 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_em88jxrxpmvh_d0938b61 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_em88jxrxpmvh_bd2217df {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_em88jxrxpmvh_e9dd15f7 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_em88jxrxpmvh_086e5475 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_em88jxrxpmvh_22ec104d {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_em88jxrxpmvh_0c9b2a42 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_em88jxrxpmvh_f1e6a419 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_em88jxrxpmvh_afa47e79 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_em88jxrxpmvh_a74eae18 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_em88jxrxpmvh_2d07127a {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_em88jxrxpmvh_83c058c2 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_em88jxrxpmvh_b6cfc0b1 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_em88jxrxpmvh_8d2004e3 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_em88jxrxpmvh_57019d4c {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_em88jxrxpmvh_2200f141 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_em88jxrxpmvh_c1dcaef9 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_em88jxrxpmvh_36f688bd {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_en7yek497fxd_83c058c2 {
        @Allocation { source = "e_en7yek497fxd"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_escq29j3tpn6_eda3a761 {
        @Allocation { source = "e_escq29j3tpn6"; target = "e_6ajt80vc98gp"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist"; }
    }
    allocation a_e_et48r7y67byj_5ab046e0 {
        @Allocation { source = "e_et48r7y67byj"; target = "e_fk5pk2k4nwc9"; targetPath = "crates/sysml-core/src/ids/live.rs"; targetSymbol = "crates::sysml-core::ids::live"; }
    }
    allocation a_e_etpd0nrhw6nj_a74eae18 {
        @Allocation { source = "e_etpd0nrhw6nj"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_ewexga31gn8e_dcc97c9a {
        @Allocation { source = "e_ewexga31gn8e"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_ewnyqmmysyac_0cad20bf {
        @Allocation { source = "e_ewnyqmmysyac"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_f0vq77mv4cwx_33944e61 {
        @Allocation { source = "e_f0vq77mv4cwx"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_f0wa537f59st_ea4d5c06 {
        @Allocation { source = "e_f0wa537f59st"; target = "e_ac62dckkkvw2"; targetPath = "crates/sysml-core/src/edit/follow.rs"; targetSymbol = "crates::sysml-core::edit::follow"; }
    }
    allocation a_e_f1hk3nt3z4p0_e4c195e4 {
        @Allocation { source = "e_f1hk3nt3z4p0"; target = "e_jskhg4afkzp7"; targetPath = "src/webview/diagram/cull.ts"; targetSymbol = "src/webview/diagram/cull"; }
    }
    allocation a_e_f1y5dn0w2bed_0c5aa883 {
        @Allocation { source = "e_f1y5dn0w2bed"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_f1y5dn0w2bed_ca641c40 {
        @Allocation { source = "e_f1y5dn0w2bed"; target = "e_tjbp1xma6t4d"; targetPath = "src/tree/properties-view.ts"; targetSymbol = "src/tree/properties-view"; }
    }
    allocation a_e_f1zcp847bqk1_52af1d30 {
        @Allocation { source = "e_f1zcp847bqk1"; target = "e_gb6a98b6hh85"; targetPath = "src/webview/diagram/metrics.ts"; targetSymbol = "src/webview/diagram/metrics"; }
    }
    allocation a_e_f2r0hq9aakmf_b449a374 {
        @Allocation { source = "e_f2r0hq9aakmf"; target = "e_fnxw68r6zv16"; targetPath = "src/diagram/nav-history.ts"; targetSymbol = "src/diagram/nav-history"; }
    }
    allocation a_e_f334qwbx539c_1f0b7d83 {
        @Allocation { source = "e_f334qwbx539c"; target = "e_j88mqq6x7j9t"; targetPath = "crates/sysml-core/src/tools/diagram_tools/check.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::check"; }
    }
    allocation a_e_f4tvb1j2p22f_927ec3ec {
        @Allocation { source = "e_f4tvb1j2p22f"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_f5ycz8d72yz2_55fd6744 {
        @Allocation { source = "e_f5ycz8d72yz2"; target = "e_816nmwh3whmw"; targetPath = "src/diagram/read-settled.ts"; targetSymbol = "src/diagram/read-settled"; }
    }
    allocation a_e_f8jzyh8bnmew_1976ad81 {
        @Allocation { source = "e_f8jzyh8bnmew"; target = "e_ffsws6dqnaph"; targetPath = "crates/sysml-cli/src/query_cmd.rs"; targetSymbol = "crates::sysml-cli::query_cmd"; }
    }
    allocation a_e_fcqyza7tp7cr_a1bc1594 {
        @Allocation { source = "e_fcqyza7tp7cr"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_fcxc6tt2pbb5_428e328d {
        @Allocation { source = "e_fcxc6tt2pbb5"; targetGlob = "src/diagram/{resolve,relations}.ts"; }
    }
    allocation a_e_fef9ae24dkmh_d1912758 {
        @Allocation { source = "e_fef9ae24dkmh"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_fh5j970nhdrh_95f2e2b0 {
        @Allocation { source = "e_fh5j970nhdrh"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_fh5j970nhdrh_bdbc4b00 {
        @Allocation { source = "e_fh5j970nhdrh"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_fjbk3g2h58s8_2e9a38cc {
        @Allocation { source = "e_fjbk3g2h58s8"; target = "e_szgtzjrtnq9z"; targetPath = "src/diagram/allocation-lines.ts"; targetSymbol = "src/diagram/allocation-lines"; }
    }
    allocation a_e_fm2vp9ebp70f_d433052b {
        @Allocation { source = "e_fm2vp9ebp70f"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_fpssnrr2rfs6_f5717984 {
        @Allocation { source = "e_fpssnrr2rfs6"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_fq2vzn2xaj56_36cc9660 {
        @Allocation { source = "e_fq2vzn2xaj56"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_fq2vzn2xaj56_e4f73650 {
        @Allocation { source = "e_fq2vzn2xaj56"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_fss2eyp383ds_3f9ec694 {
        @Allocation { source = "e_fss2eyp383ds"; target = "e_bp56sarqy497"; targetPath = "crates/sysml-core/src/ids/migrate.rs"; targetSymbol = "crates::sysml-core::ids::migrate"; }
    }
    allocation a_e_ftr5g4yydphf_7b3dd0ce {
        @Allocation { source = "e_ftr5g4yydphf"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_ftr5g4yydphf_53b1d7a8 {
        @Allocation { source = "e_ftr5g4yydphf"; target = "e_5zcf2qgkx3zh"; targetPath = "src/tree/hold-selection.ts"; targetSymbol = "src/tree/hold-selection"; }
    }
    allocation a_e_ftr5g4yydphf_f2bb351c {
        @Allocation { source = "e_ftr5g4yydphf"; target = "e_q39mg5xmnfdx"; targetPath = "src/tree/rescan-scheduler.ts"; targetSymbol = "src/tree/rescan-scheduler"; }
    }
    allocation a_e_fwbpwtctq0m2_6fb38d9e {
        @Allocation { source = "e_fwbpwtctq0m2"; target = "e_6q30r6kn8gwt"; targetPath = "src/shared/edit/redefine.ts"; targetSymbol = "src/shared/edit/redefine"; }
    }
    allocation a_e_fxhkc94yhapb_2bf5f6f0 {
        @Allocation { source = "e_fxhkc94yhapb"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_fyr9501jzrvc_e03e264a {
        @Allocation { source = "e_fyr9501jzrvc"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_fyrrd3tm5w46_c179b56a {
        @Allocation { source = "e_fyrrd3tm5w46"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_g38923dmgcg1_0f62d427 {
        @Allocation { source = "e_g38923dmgcg1"; target = "e_eb1wd2nbf8ts"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery"; }
    }
    allocation a_e_g65q8f4h0tya_aa2cce7f {
        @Allocation { source = "e_g65q8f4h0tya"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_g6aayzbcpeg3_dbaa10d5 {
        @Allocation { source = "e_g6aayzbcpeg3"; target = "e_gf20jj1rfa8x"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run"; }
    }
    allocation a_e_gbxh3q986e8v_0962d48c {
        @Allocation { source = "e_gbxh3q986e8v"; target = "e_zhy97xd0c781"; targetPath = "crates/sysml-core/src/edit/expression.rs"; targetSymbol = "crates::sysml-core::edit::expression"; }
    }
    allocation a_e_gcqv9qyfp8s8_3d9f753b {
        @Allocation { source = "e_gcqv9qyfp8s8"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_gdb47nwpqca0_89a4038f {
        @Allocation { source = "e_gdb47nwpqca0"; targetGlob = "crates/sysml-ls/src/{socket,winpipe}.rs"; }
    }
    allocation a_e_gdtjk3yyw8nm_d2b1e408 {
        @Allocation { source = "e_gdtjk3yyw8nm"; target = "e_xfyb956gyjms"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server"; }
    }
    allocation a_e_gdxs8vaq5119_650375c2 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_9b62c291 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_54365d82 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_5babf68c {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_a1bc1594 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_ba625221 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_feda391b {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_50571f54 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_77b0ed7c {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_9e21b89a {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_5f9f519e {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_67858fe5 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_7e2509f1 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_5bf660cb {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_gdxs8vaq5119_29bfab5a {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_gdxs8vaq5119_aa29d463 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_gdxs8vaq5119_497f03bb {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_gdxs8vaq5119_eb0bd847 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_gdxs8vaq5119_d6472b95 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_9c35ca38 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_1d9a701e {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_55b2ad54 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_dcc97c9a {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_99d58584 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_2962ba5a {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_1fdbfcd8 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_c3f91ab9 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_c5fae75f {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_4a847086 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_gdxs8vaq5119_e4805c0f {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_gdxs8vaq5119_71ad71c9 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_gdxs8vaq5119_f1bedda1 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_gdxs8vaq5119_42d7999a {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_gdxs8vaq5119_9a764048 {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_gdxs8vaq5119_ddeff76a {
        @Allocation { source = "e_gdxs8vaq5119"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_gdxs8vaq5119_7f7dd286 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_gdxs8vaq5119_95f2e2b0 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_gdxs8vaq5119_c5e687bb {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_gdxs8vaq5119_33944e61 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_gdxs8vaq5119_d0938b61 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_gdxs8vaq5119_bd2217df {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_gdxs8vaq5119_e9dd15f7 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_gdxs8vaq5119_086e5475 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_gdxs8vaq5119_54710faf {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_gdxs8vaq5119_22ec104d {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_gdxs8vaq5119_23108e47 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_gdxs8vaq5119_0c9b2a42 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_gdxs8vaq5119_f1e6a419 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_gdxs8vaq5119_ea056448 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_gdxs8vaq5119_d068c893 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_gdxs8vaq5119_afa47e79 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_gdxs8vaq5119_bdbc4b00 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_gdxs8vaq5119_a74eae18 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_gdxs8vaq5119_83c058c2 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_gdxs8vaq5119_b6cfc0b1 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_gdxs8vaq5119_ef4bacef {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_gdxs8vaq5119_8d2004e3 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_gdxs8vaq5119_57019d4c {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_gdxs8vaq5119_2200f141 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_gdxs8vaq5119_c1dcaef9 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_gdxs8vaq5119_36f688bd {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_gdxs8vaq5119_aa2cce7f {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_gf7v12zftee9_d3261c78 {
        @Allocation { source = "e_gf7v12zftee9"; target = "e_g9kmfa9v9cd5"; targetPath = "src/webview/diagram/loops.ts"; targetSymbol = "src/webview/diagram/loops"; }
    }
    allocation a_e_gh7efxffv5dy_96de415a {
        @Allocation { source = "e_gh7efxffv5dy"; target = "e_9wvfxewnp39j"; targetPath = "src/dodaf/commands.ts"; targetSymbol = "src/dodaf/commands"; }
    }
    allocation a_e_ghfhnjdwskmw_c9a63be8 {
        @Allocation { source = "e_ghfhnjdwskmw"; target = "e_2mrf9t0s7n1t"; targetPath = "src/webview/diagram/snap.ts"; targetSymbol = "src/webview/diagram/snap"; }
    }
    allocation a_e_ghksshes3sqh_abd2c2d4 {
        @Allocation { source = "e_ghksshes3sqh"; target = "e_rt80f79azzpy"; targetPath = "src/markdown/preview.ts"; targetSymbol = "src/markdown/preview"; }
    }
    allocation a_e_gjrcbmn3b4nv_f404487e {
        @Allocation { source = "e_gjrcbmn3b4nv"; target = "e_fz4078pp7djb"; targetPath = "src/requirements/queries.ts"; targetSymbol = "src/requirements/queries"; }
    }
    allocation a_e_gkkhns2txc04_bd2217df {
        @Allocation { source = "e_gkkhns2txc04"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_gp4smbd85cv1_97225164 {
        @Allocation { source = "e_gp4smbd85cv1"; target = "e_dfp7an5f6m1r"; targetPath = "src/diagram/agent-service.ts"; targetSymbol = "src/diagram/agent-service"; }
    }
    allocation a_e_grxhzwatg1q7_36cc9660 {
        @Allocation { source = "e_grxhzwatg1q7"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_grxhzwatg1q7_e4f73650 {
        @Allocation { source = "e_grxhzwatg1q7"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_gsz5gqecm93p_6da498b8 {
        @Allocation { source = "e_gsz5gqecm93p"; target = "e_zt38ptfmnjzd"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior"; }
    }
    allocation a_e_gt3a3kxrnck0_d8869908 {
        @Allocation { source = "e_gt3a3kxrnck0"; target = "e_4gnph3kw56c4"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands"; }
    }
    allocation a_e_gvcwnp76q9x4_f5717984 {
        @Allocation { source = "e_gvcwnp76q9x4"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_gxa5e33wnxzc_7d6acbe6 {
        @Allocation { source = "e_gxa5e33wnxzc"; target = "e_zqmt55g53mnk"; targetPath = "src/webview/diagram/menu.ts"; targetSymbol = "src/webview/diagram/menu"; }
    }
    allocation a_e_gyd8mk3ghxjj_c88e4680 {
        @Allocation { source = "e_gyd8mk3ghxjj"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_h144x2y6a5t2_b74d1580 {
        @Allocation { source = "e_h144x2y6a5t2"; target = "e_kyj1ryf4n4fg"; targetPath = "src/diagram/open-phases.ts"; targetSymbol = "src/diagram/open-phases"; }
    }
    allocation a_e_h2qnq5axd596_2725d7df {
        @Allocation { source = "e_h2qnq5axd596"; target = "e_46yn93512978"; targetPath = "crates/sysml-cli/src/fmt_cmd.rs"; targetSymbol = "crates::sysml-cli::fmt_cmd"; }
    }
    allocation a_e_h2ss8skrjbz4_d2b1e408 {
        @Allocation { source = "e_h2ss8skrjbz4"; target = "e_xfyb956gyjms"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server"; }
    }
    allocation a_e_h2thb1f3vf39_5d62ad8c {
        @Allocation { source = "e_h2thb1f3vf39"; target = "e_h8byqtv9nztp"; targetPath = "crates/sysml-core/src/edit/add_member.rs"; targetSymbol = "crates::sysml-core::edit::add_member"; }
    }
    allocation a_e_h4sb4t3tsb30_a3e53e78 {
        @Allocation { source = "e_h4sb4t3tsb30"; target = "e_eck61d8gty7f"; targetPath = "scripts/generate-manifest.ts"; targetSymbol = "scripts/generate-manifest"; }
    }
    allocation a_e_h4sckvj0j3x5_3abd84b2 {
        @Allocation { source = "e_h4sckvj0j3x5"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_h64jt09wv6n0_c179b56a {
        @Allocation { source = "e_h64jt09wv6n0"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_h6kydybds9ga_934a9760 {
        @Allocation { source = "e_h6kydybds9ga"; target = "e_th6yfgj9t8jp"; targetPath = "src/webview/diagram/group-hulls.ts"; targetSymbol = "src/webview/diagram/group-hulls"; }
    }
    allocation a_e_h6w98mh87rz2_2343b9e4 {
        @Allocation { source = "e_h6w98mh87rz2"; target = "e_w7826w1jrc1d"; targetPath = "src/webview/viewer/main.ts"; targetSymbol = "src/webview/viewer/main"; }
    }
    allocation a_e_h8gjg1ft8hk3_10cf1b14 {
        @Allocation { source = "e_h8gjg1ft8hk3"; target = "e_6a3k19kk42a2"; targetPath = "src/shared/diagram-format.ts"; targetSymbol = "src/shared/diagram-format"; }
    }
    allocation a_e_h8zt808qjwdk_4197b84d {
        @Allocation { source = "e_h8zt808qjwdk"; targetGlob = "src/agent-tools/{index,schema}.ts"; }
    }
    allocation a_e_h92g7j0z8h7s_f9be0016 {
        @Allocation { source = "e_h92g7j0z8h7s"; target = "e_98twv2rphr95"; targetPath = "src/shared/nest-family.ts"; targetSymbol = "src/shared/nest-family"; }
    }
    allocation a_e_h92g7j0z8h7s_ce57021e {
        @Allocation { source = "e_h92g7j0z8h7s"; target = "e_mb1yd2jmr20q"; targetPath = "src/shared/reference-key.ts"; targetSymbol = "src/shared/reference-key"; }
    }
    allocation a_e_hbckqe8kdg8r_2d07127a {
        @Allocation { source = "e_hbckqe8kdg8r"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_hd8cs91z35gx_50571f54 {
        @Allocation { source = "e_hd8cs91z35gx"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_hdcnk7n7tx62_062d948b {
        @Allocation { source = "e_hdcnk7n7tx62"; target = "e_3hbpttt29d0z"; targetPath = "crates/sysml-core/src/pipeline.rs"; targetSymbol = "crates::sysml-core::pipeline"; }
    }
    allocation a_e_hh8v159xnzjk_33944e61 {
        @Allocation { source = "e_hh8v159xnzjk"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_hhcy0xbqdf0z_60dff636 {
        @Allocation { source = "e_hhcy0xbqdf0z"; target = "e_3n45jnpz5pt9"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools"; }
    }
    allocation a_e_hhhvrbdzvde0_da5b9802 {
        @Allocation { source = "e_hhhvrbdzvde0"; target = "e_411aqvs6d34e"; targetPath = "src/client/workspace-files.ts"; targetSymbol = "src/client/workspace-files"; }
    }
    allocation a_e_hhx4c4sz1qr9_f5717984 {
        @Allocation { source = "e_hhx4c4sz1qr9"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_hk6n8r7hfc7x_6f7ad738 {
        @Allocation { source = "e_hk6n8r7hfc7x"; target = "e_ypphh3gm2jdf"; targetPath = "src/shared/edit/repair.ts"; targetSymbol = "src/shared/edit/repair"; }
    }
    allocation a_e_hk6n8r7hfc7x_8f6115e0 {
        @Allocation { source = "e_hk6n8r7hfc7x"; target = "e_zzh7r78gp9xt"; targetPath = "src/shared/edit/direction.ts"; targetSymbol = "src/shared/edit/direction"; }
    }
    allocation a_e_hpnnyf9zgem5_0d7e71b6 {
        @Allocation { source = "e_hpnnyf9zgem5"; target = "e_kzb9znxfr01e"; targetPath = "crates/sysml-core/src/ids/reconcile.rs"; targetSymbol = "crates::sysml-core::ids::reconcile"; }
    }
    allocation a_e_hqm2d2234kpt_aa52ffa0 {
        @Allocation { source = "e_hqm2d2234kpt"; target = "e_jnweyka1zgqk"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_hr5464y2n8mh_c5e687bb {
        @Allocation { source = "e_hr5464y2n8mh"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_hsd02pggn8n8_0340494b {
        @Allocation { source = "e_hsd02pggn8n8"; target = "e_ysc2nfmhfaas"; targetPath = "scripts/dev.sh"; targetSymbol = "scripts/dev.sh"; }
    }
    allocation a_e_hsx9psyjzy1a_a44ba368 {
        @Allocation { source = "e_hsx9psyjzy1a"; target = "e_3vbdys421kjm"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_hsy07m6m9eqq_60dff636 {
        @Allocation { source = "e_hsy07m6m9eqq"; target = "e_3n45jnpz5pt9"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools"; }
    }
    allocation a_e_hwhj8kdcfjf0_ba625221 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_feda391b {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_50571f54 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_77b0ed7c {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_9e21b89a {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_5f9f519e {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_67858fe5 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_7e2509f1 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_5bf660cb {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_29bfab5a {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_aa29d463 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_497f03bb {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_eb0bd847 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_d6472b95 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_9c35ca38 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_1d9a701e {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_55b2ad54 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_dcc97c9a {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_99d58584 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_2962ba5a {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_1fdbfcd8 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_c3f91ab9 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_c5fae75f {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_4a847086 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_hwhj8kdcfjf0_6c1d3072 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_88451103 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_1a393eb3 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_18d6be1a {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_50dfdc2f {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_c8ba2c8c {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_440a2d34 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_725640bd {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_9efa69f5 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_1f7de515 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_78e98478 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_3b331676 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_431940b4 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_1a9acde8 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_d867d25e {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_e03e264a {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_94cdddc9 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_b03274fa {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_5ad94e61 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_3d9f753b {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_8153f92c {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_12ac286d {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_2bf5f6f0 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_5eda9a4d {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_c7063f60 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_193bc895 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_hwhj8kdcfjf0_0c5aa883 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_14b7de24 {
        @Allocation { source = "e_hwhj8kdcfjf0"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_hwhj8kdcfjf0_927ec3ec {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_hwhj8kdcfjf0_7f7dd286 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_hwhj8kdcfjf0_c5e687bb {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_hwhj8kdcfjf0_6a71686a {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_hwhj8kdcfjf0_33944e61 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_hwhj8kdcfjf0_d0938b61 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_hwhj8kdcfjf0_bd2217df {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_hwhj8kdcfjf0_e9dd15f7 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_hwhj8kdcfjf0_086e5475 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_hwhj8kdcfjf0_22ec104d {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_hwhj8kdcfjf0_0c9b2a42 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_hwhj8kdcfjf0_f1e6a419 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_hwhj8kdcfjf0_afa47e79 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_hwhj8kdcfjf0_a74eae18 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_hwhj8kdcfjf0_2d07127a {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_hwhj8kdcfjf0_83c058c2 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_hwhj8kdcfjf0_b6cfc0b1 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_hwhj8kdcfjf0_8d2004e3 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_hwhj8kdcfjf0_57019d4c {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_hwhj8kdcfjf0_2200f141 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_hwhj8kdcfjf0_c1dcaef9 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_hwhj8kdcfjf0_36f688bd {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_hxytb1j99x3q_cc038257 {
        @Allocation { source = "e_hxytb1j99x3q"; targetGlob = "src/webview/diagram/{svg,summary,export-map}.ts"; }
    }
    allocation a_e_hy95txm9156z_84180b7d {
        @Allocation { source = "e_hy95txm9156z"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_j16nqpz5zgeb_ba2c1039 {
        @Allocation { source = "e_j16nqpz5zgeb"; target = "e_8vehqj8k075e"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock"; }
    }
    allocation a_e_j3ct7w67mtw0_7aa43682 {
        @Allocation { source = "e_j3ct7w67mtw0"; target = "e_npbgpwrn8v8d"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_j4e14ww6efr2_83c058c2 {
        @Allocation { source = "e_j4e14ww6efr2"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_j4gj7bhxvqta_831a0b40 {
        @Allocation { source = "e_j4gj7bhxvqta"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_j6p34ver5v6t_5babf68c {
        @Allocation { source = "e_j6p34ver5v6t"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_j8e3y6vqrr0v_48c97aa8 {
        @Allocation { source = "e_j8e3y6vqrr0v"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_j9sz1bg9cg82_e854c1b0 {
        @Allocation { source = "e_j9sz1bg9cg82"; target = "e_7fwn8xba0m9v"; targetPath = "src/webview/markdown/preview.ts"; targetSymbol = "src/webview/markdown/preview"; }
    }
    allocation a_e_jcjp87jb60zs_95a615c6 {
        @Allocation { source = "e_jcjp87jb60zs"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_jcz218frjqr8_1a0d7e28 {
        @Allocation { source = "e_jcz218frjqr8"; target = "e_825m9c10ym1v"; targetPath = "src/shared/diagram-groups.ts"; targetSymbol = "src/shared/diagram-groups"; }
    }
    allocation a_e_jdeqd7de3r7c_354191e4 {
        @Allocation { source = "e_jdeqd7de3r7c"; target = "e_8j8ptg830ym0"; targetPath = "src/diagram/groups.ts"; targetSymbol = "src/diagram/groups"; }
    }
    allocation a_e_je5femnhjjn6_a74eae18 {
        @Allocation { source = "e_je5femnhjjn6"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_jgkawqdhtr43_431940b4 {
        @Allocation { source = "e_jgkawqdhtr43"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_jk6yxdfk7qm8_7b3dd0ce {
        @Allocation { source = "e_jk6yxdfk7qm8"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_jk6yxdfk7qm8_4dba2680 {
        @Allocation { source = "e_jk6yxdfk7qm8"; target = "e_m54ca58q53xg"; targetPath = "src/tree/drop.ts"; targetSymbol = "src/tree/drop"; }
    }
    allocation a_e_jmsvvr8wwdyf_f252ebfe {
        @Allocation { source = "e_jmsvvr8wwdyf"; target = "e_n5e5qhmaw9fd"; targetPath = "src/webview/diagram/selection-layout.ts"; targetSymbol = "src/webview/diagram/selection-layout"; }
    }
    allocation a_e_jn32zpr33e6g_36cc9660 {
        @Allocation { source = "e_jn32zpr33e6g"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_jn32zpr33e6g_e4f73650 {
        @Allocation { source = "e_jn32zpr33e6g"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_jpdaed7gcdn2_f5717984 {
        @Allocation { source = "e_jpdaed7gcdn2"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_jqnqc7jx5c84_0cd7f719 {
        @Allocation { source = "e_jqnqc7jx5c84"; targetGlob = "crates/sysml-core/src/{engine,workspace}.rs"; }
    }
    allocation a_e_jrks3g84x2fd_9b6e726f {
        @Allocation { source = "e_jrks3g84x2fd"; target = "e_by7wty30sead"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver"; }
    }
    allocation a_e_jsdjjc0gx4fg_aa2cce7f {
        @Allocation { source = "e_jsdjjc0gx4fg"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_jt6hpz6emztp_2343b9e4 {
        @Allocation { source = "e_jt6hpz6emztp"; target = "e_w7826w1jrc1d"; targetPath = "src/webview/viewer/main.ts"; targetSymbol = "src/webview/viewer/main"; }
    }
    allocation a_e_jxqzfydzmyfn_2343b9e4 {
        @Allocation { source = "e_jxqzfydzmyfn"; target = "e_w7826w1jrc1d"; targetPath = "src/webview/viewer/main.ts"; targetSymbol = "src/webview/viewer/main"; }
    }
    allocation a_e_jxybz6cvfyxb_725640bd {
        @Allocation { source = "e_jxybz6cvfyxb"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_jyavbx39wmf6_f9c8f8d0 {
        @Allocation { source = "e_jyavbx39wmf6"; target = "e_14vjh3h4x1g0"; targetPath = "src/client/core-setting.ts"; targetSymbol = "src/client/core-setting"; }
    }
    allocation a_e_jyavbx39wmf6_1b7790db {
        @Allocation { source = "e_jyavbx39wmf6"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_jyd5qndte6nq_021f3613 {
        @Allocation { source = "e_jyd5qndte6nq"; target = "e_4wwm459we0vd"; targetPath = "crates/sysml-cli/src/diagrams_cmd.rs"; targetSymbol = "crates::sysml-cli::diagrams_cmd"; }
    }
    allocation a_e_k01b5a401q16_d9ab0bda {
        @Allocation { source = "e_k01b5a401q16"; target = "e_w5tzm9ecv97d"; targetPath = "src/webview/diagram/channel-router.ts"; targetSymbol = "src/webview/diagram/channel-router"; }
    }
    allocation a_e_k0atbg5efk2p_af8e6cee {
        @Allocation { source = "e_k0atbg5efk2p"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind}.rs"; }
    }
    allocation a_e_k1yanvfg5d5p_2b0281d7 {
        @Allocation { source = "e_k1yanvfg5d5p"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_k2a97h9vq0dh_bdbc4b00 {
        @Allocation { source = "e_k2a97h9vq0dh"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_k2b26b803ypy_36cc9660 {
        @Allocation { source = "e_k2b26b803ypy"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_k2b26b803ypy_e4f73650 {
        @Allocation { source = "e_k2b26b803ypy"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_k4716wb61m6t_83c058c2 {
        @Allocation { source = "e_k4716wb61m6t"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_k4h94essh1je_6c6f29e4 {
        @Allocation { source = "e_k4h94essh1je"; target = "e_6ndcnjk5ygww"; targetPath = "crates/sysml-core/src/edit/nest.rs"; targetSymbol = "crates::sysml-core::edit::nest"; }
    }
    allocation a_e_k58mej22me11_fba0e2af {
        @Allocation { source = "e_k58mej22me11"; targetGlob = "crates/sysml-cli/src/{main,args}.rs"; }
    }
    allocation a_e_k6q354h9sd9w_83c058c2 {
        @Allocation { source = "e_k6q354h9sd9w"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_k7sg1r5t3pfj_2989d7d0 {
        @Allocation { source = "e_k7sg1r5t3pfj"; target = "e_dkpnz48byz36"; targetPath = "src/diagram/naming.ts"; targetSymbol = "src/diagram/naming"; }
    }
    allocation a_e_k9fj9hs331ah_bb2ec358 {
        @Allocation { source = "e_k9fj9hs331ah"; target = "e_na3tasz82rbr"; targetPath = "src/dodaf/structure.ts"; targetSymbol = "src/dodaf/structure"; }
    }
    allocation a_e_kbds1cjy16ch_9a764048 {
        @Allocation { source = "e_kbds1cjy16ch"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_kccj1ck72jv4_91e6cf93 {
        @Allocation { source = "e_kccj1ck72jv4"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_kcsgwvmfp4e8_6f634e26 {
        @Allocation { source = "e_kcsgwvmfp4e8"; target = "e_7qb989dqpwvd"; targetPath = "crates/sysml-core/src/edit/insert.rs"; targetSymbol = "crates::sysml-core::edit::insert"; }
    }
    allocation a_e_kcxqxed9cv53_f1e6a419 {
        @Allocation { source = "e_kcxqxed9cv53"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_kgvg16taapxd_c179b56a {
        @Allocation { source = "e_kgvg16taapxd"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_kmj1qk57zpwa_1a9acde8 {
        @Allocation { source = "e_kmj1qk57zpwa"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_kmj1qk57zpwa_d867d25e {
        @Allocation { source = "e_kmj1qk57zpwa"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_kn3cd121rddx_c9cbfcb2 {
        @Allocation { source = "e_kn3cd121rddx"; target = "e_hkz0z59q5mwd"; targetPath = "scripts/check-vsix.ts"; targetSymbol = "scripts/check-vsix"; }
    }
    allocation a_e_knyfqhexnvm3_36cc9660 {
        @Allocation { source = "e_knyfqhexnvm3"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_knyfqhexnvm3_e4f73650 {
        @Allocation { source = "e_knyfqhexnvm3"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_kq1n7xkn0mcf_87445e00 {
        @Allocation { source = "e_kq1n7xkn0mcf"; target = "e_27tj0ms20w6b"; targetPath = "src/client/model-readers.ts"; targetSymbol = "src/client/model-readers"; }
    }
    allocation a_e_kqzvymd2gjca_95a615c6 {
        @Allocation { source = "e_kqzvymd2gjca"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_kry3qjsz5gwb_6c585e56 {
        @Allocation { source = "e_kry3qjsz5gwb"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_kry3qjsz5gwb_91e6cf93 {
        @Allocation { source = "e_kry3qjsz5gwb"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_kry3qjsz5gwb_c179b56a {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_ksxpcj9gnp5k_5180f020 {
        @Allocation { source = "e_ksxpcj9gnp5k"; target = "e_qwnd572f7mdr"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing"; }
    }
    allocation a_e_kt63r049156q_440a2d34 {
        @Allocation { source = "e_kt63r049156q"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_kt63r049156q_725640bd {
        @Allocation { source = "e_kt63r049156q"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_kt63r049156q_78e98478 {
        @Allocation { source = "e_kt63r049156q"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_kt63r049156q_3b331676 {
        @Allocation { source = "e_kt63r049156q"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_kvemvdxdj81d_130eb170 {
        @Allocation { source = "e_kvemvdxdj81d"; target = "e_q2repjv9ganx"; targetPath = "crates/sysml-core/src/edit/behavior_model.rs"; targetSymbol = "crates::sysml-core::edit::behavior_model"; }
    }
    allocation a_e_kxpf1emrkp05_23108e47 {
        @Allocation { source = "e_kxpf1emrkp05"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_ky65sny12bg6_09f389ce {
        @Allocation { source = "e_ky65sny12bg6"; targetGlob = "src/agent-tools/{ui-tools,ui-support}.ts"; }
    }
    allocation a_e_m31fv0v3ddxk_01b31245 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_m31fv0v3ddxk_650375c2 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_9b62c291 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_54365d82 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_5babf68c {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_a1bc1594 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_ba625221 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_feda391b {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_50571f54 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_77b0ed7c {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_9e21b89a {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_5f9f519e {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_67858fe5 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_7e2509f1 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_5bf660cb {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_m31fv0v3ddxk_29bfab5a {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_m31fv0v3ddxk_aa29d463 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_m31fv0v3ddxk_497f03bb {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_m31fv0v3ddxk_eb0bd847 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_m31fv0v3ddxk_d6472b95 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_9c35ca38 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_1d9a701e {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_55b2ad54 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_dcc97c9a {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_99d58584 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_2962ba5a {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_1fdbfcd8 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_c3f91ab9 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_c5fae75f {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_9c27ac4d {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-physical/src/extract/**"; }
    }
    allocation a_e_m31fv0v3ddxk_5120e1d0 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_1f404b22 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-physical/src/{config,library,lib}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_fc68adbe {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "crates/sysml-physical/src/{run,tools}.rs"; }
    }
    allocation a_e_m31fv0v3ddxk_7c4f4940 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "scripts/{check-vsix,gallery-viewer,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_m31fv0v3ddxk_1c5ea0a9 {
        @Allocation { source = "e_m31fv0v3ddxk"; targetGlob = "scripts/{install,test-install}.sh"; }
    }
    allocation a_e_m31fv0v3ddxk_ac5771e5 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_0qvbk6res4f2"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids"; }
    }
    allocation a_e_m31fv0v3ddxk_f8ff985c {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_11jzhpqfbph4"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_m31fv0v3ddxk_7f7dd286 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_m31fv0v3ddxk_c5e687bb {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_m31fv0v3ddxk_84180b7d {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_m31fv0v3ddxk_33944e61 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_m31fv0v3ddxk_e9dd15f7 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_m31fv0v3ddxk_d433052b {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_m31fv0v3ddxk_086e5475 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_m31fv0v3ddxk_54710faf {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_m31fv0v3ddxk_22ec104d {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_m31fv0v3ddxk_23108e47 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_m31fv0v3ddxk_0c9b2a42 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_m31fv0v3ddxk_d068c893 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_m31fv0v3ddxk_a74eae18 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_m31fv0v3ddxk_50a52025 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_m5yd5rkqb3w7"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_m31fv0v3ddxk_b6cfc0b1 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_m31fv0v3ddxk_ef4bacef {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_m31fv0v3ddxk_8d2004e3 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_m31fv0v3ddxk_57019d4c {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_m31fv0v3ddxk_c1dcaef9 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_m31fv0v3ddxk_36f688bd {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_m31fv0v3ddxk_0340494b {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_ysc2nfmhfaas"; targetPath = "scripts/dev.sh"; targetSymbol = "scripts/dev.sh"; }
    }
    allocation a_e_m4k8df8rt5nr_086e5475 {
        @Allocation { source = "e_m4k8df8rt5nr"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_m5jnrdj2jmxf_6c1d3072 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_88451103 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_1a393eb3 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_18d6be1a {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_m5jnrdj2jmxf_50dfdc2f {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_m5jnrdj2jmxf_c8ba2c8c {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_440a2d34 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_725640bd {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_9efa69f5 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_1f7de515 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_78e98478 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_3b331676 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_431940b4 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_1a9acde8 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_m5jnrdj2jmxf_d867d25e {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_e03e264a {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_94cdddc9 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_b03274fa {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_5ad94e61 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_3d9f753b {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_8153f92c {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_m5jnrdj2jmxf_12ac286d {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_m5jnrdj2jmxf_2bf5f6f0 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_5eda9a4d {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_c7063f60 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_193bc895 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_m5jnrdj2jmxf_0c5aa883 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_m5jnrdj2jmxf_14b7de24 {
        @Allocation { source = "e_m5jnrdj2jmxf"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_m5jnrdj2jmxf_927ec3ec {
        @Allocation { source = "e_m5jnrdj2jmxf"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_m5jnrdj2jmxf_6a71686a {
        @Allocation { source = "e_m5jnrdj2jmxf"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_m5jnrdj2jmxf_2d07127a {
        @Allocation { source = "e_m5jnrdj2jmxf"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_m5k3qt4mwzx0_47f39bb3 {
        @Allocation { source = "e_m5k3qt4mwzx0"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_m5r2pjas8t0y_9b62c291 {
        @Allocation { source = "e_m5r2pjas8t0y"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_m6syw3xk4pdp_ed1dd434 {
        @Allocation { source = "e_m6syw3xk4pdp"; target = "e_wkgtg5ej9key"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
    }
    allocation a_e_m74nb19j0d0b_afa47e79 {
        @Allocation { source = "e_m74nb19j0d0b"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_m7rp269cw1hf_d69f578e {
        @Allocation { source = "e_m7rp269cw1hf"; target = "e_b38g5w2wrdvt"; targetPath = "src/diagram/shown-in.ts"; targetSymbol = "src/diagram/shown-in"; }
    }
    allocation a_e_m83q60r3khg8_d49eb1d3 {
        @Allocation { source = "e_m83q60r3khg8"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_ba625221 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_feda391b {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_50571f54 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_77b0ed7c {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_9e21b89a {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_5f9f519e {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_67858fe5 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_7e2509f1 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_5bf660cb {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_m8b7y3hftrvc_29bfab5a {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_m8b7y3hftrvc_aa29d463 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_m8b7y3hftrvc_497f03bb {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_m8b7y3hftrvc_eb0bd847 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_m8b7y3hftrvc_d6472b95 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_9c35ca38 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_1d9a701e {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_55b2ad54 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_dcc97c9a {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_99d58584 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_2962ba5a {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_1fdbfcd8 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_c3f91ab9 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_c5fae75f {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_4a847086 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_m8b7y3hftrvc_6c1d3072 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_88451103 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_1a393eb3 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_18d6be1a {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_m8b7y3hftrvc_50dfdc2f {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_m8b7y3hftrvc_c8ba2c8c {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_440a2d34 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_725640bd {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_9efa69f5 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_1f7de515 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_78e98478 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_3b331676 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_431940b4 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_1a9acde8 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_m8b7y3hftrvc_d867d25e {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_e03e264a {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_94cdddc9 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_b03274fa {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_5ad94e61 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_3d9f753b {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_d615ef63 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_0add69bf {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/requirements/{protocol,matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_8153f92c {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_m8b7y3hftrvc_12ac286d {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_m8b7y3hftrvc_2bf5f6f0 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_5eda9a4d {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_c7063f60 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_193bc895 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_0c5aa883 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_m8b7y3hftrvc_d2003e42 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_2b0281d7 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_m8b7y3hftrvc_14b7de24 {
        @Allocation { source = "e_m8b7y3hftrvc"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_m8b7y3hftrvc_927ec3ec {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_m8b7y3hftrvc_7f7dd286 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_m8b7y3hftrvc_c5e687bb {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_m8b7y3hftrvc_6a71686a {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_m8b7y3hftrvc_33944e61 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_m8b7y3hftrvc_d0938b61 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_m8b7y3hftrvc_bd2217df {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_m8b7y3hftrvc_e9dd15f7 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_m8b7y3hftrvc_086e5475 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_m8b7y3hftrvc_22ec104d {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_m8b7y3hftrvc_0c9b2a42 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_m8b7y3hftrvc_f1e6a419 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_m8b7y3hftrvc_afa47e79 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_m8b7y3hftrvc_a74eae18 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_m8b7y3hftrvc_2d07127a {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_m8b7y3hftrvc_83c058c2 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_m8b7y3hftrvc_b6cfc0b1 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_m8b7y3hftrvc_8d2004e3 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_m8b7y3hftrvc_57019d4c {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_m8b7y3hftrvc_2200f141 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_m8b7y3hftrvc_c1dcaef9 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_m8b7y3hftrvc_36f688bd {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_m8bf03dmg485_acf2cf3a {
        @Allocation { source = "e_m8bf03dmg485"; target = "e_chkpsrmp467n"; targetPath = "crates/sysml-core/src/tools/dodaf.rs"; targetSymbol = "crates::sysml-core::tools::dodaf"; }
    }
    allocation a_e_m8zkjpybnc7t_1d9a701e {
        @Allocation { source = "e_m8zkjpybnc7t"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_m9v66aehzzh1_2de7ba68 {
        @Allocation { source = "e_m9v66aehzzh1"; target = "e_yczc0h95tp1b"; targetPath = "src/model-service/browser.ts"; targetSymbol = "src/model-service/browser"; }
    }
    allocation a_e_ma5nd21nf90s_eb6a6774 {
        @Allocation { source = "e_ma5nd21nf90s"; targetGlob = "src/diagram/{write-file,write-uri}.ts"; }
    }
    allocation a_e_man5j9rntavp_8449bc24 {
        @Allocation { source = "e_man5j9rntavp"; target = "e_wcmfkk4dbctm"; targetPath = "src/webview/diagram/layout-groups.ts"; targetSymbol = "src/webview/diagram/layout-groups"; }
    }
    allocation a_e_megm1wvs3psp_0c9b2a42 {
        @Allocation { source = "e_megm1wvs3psp"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_memcsvqs1mz2_b6cfc0b1 {
        @Allocation { source = "e_memcsvqs1mz2"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_mfea8341ttha_a74eae18 {
        @Allocation { source = "e_mfea8341ttha"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_mhy3yvm5cgqc_eeeeec74 {
        @Allocation { source = "e_mhy3yvm5cgqc"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_mjcq37t7wb4r_8519119c {
        @Allocation { source = "e_mjcq37t7wb4r"; target = "e_8xmz144bgtnb"; targetPath = "src/requirements/controller.ts"; targetSymbol = "src/requirements/controller"; }
    }
    allocation a_e_mr36s0x2gy24_23108e47 {
        @Allocation { source = "e_mr36s0x2gy24"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_mscy72j455dm_14b7de24 {
        @Allocation { source = "e_mscy72j455dm"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_mscy72j455dm_820d6e36 {
        @Allocation { source = "e_mscy72j455dm"; target = "e_v945bce1m1hz"; targetPath = "src/tree/search-view.ts"; targetSymbol = "src/tree/search-view"; }
    }
    allocation a_e_mvteq73s79x9_086e5475 {
        @Allocation { source = "e_mvteq73s79x9"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_mwbm18scqxyq_b03274fa {
        @Allocation { source = "e_mwbm18scqxyq"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_mxgnqpkc7aa4_021f3613 {
        @Allocation { source = "e_mxgnqpkc7aa4"; target = "e_4wwm459we0vd"; targetPath = "crates/sysml-cli/src/diagrams_cmd.rs"; targetSymbol = "crates::sysml-cli::diagrams_cmd"; }
    }
    allocation a_e_my07thpyc273_c88e4680 {
        @Allocation { source = "e_my07thpyc273"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_mykjdgmtshad_1d99d08e {
        @Allocation { source = "e_mykjdgmtshad"; target = "e_9g0zkgvzm33e"; targetPath = "crates/sysml-core/src/edit/connect.rs"; targetSymbol = "crates::sysml-core::edit::connect"; }
    }
    allocation a_e_mz5t3tnkf08a_c88e4680 {
        @Allocation { source = "e_mz5t3tnkf08a"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_n1g98p2ebzq9_6c1d3072 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_88451103 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_1a393eb3 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_18d6be1a {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_n1g98p2ebzq9_50dfdc2f {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_n1g98p2ebzq9_c8ba2c8c {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_440a2d34 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_725640bd {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_9efa69f5 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_1f7de515 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_78e98478 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_3b331676 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_431940b4 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_1a9acde8 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_n1g98p2ebzq9_d867d25e {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_e03e264a {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_94cdddc9 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_b03274fa {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_5ad94e61 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_3d9f753b {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_8153f92c {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_n1g98p2ebzq9_12ac286d {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_n1g98p2ebzq9_2bf5f6f0 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_5eda9a4d {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_c7063f60 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_193bc895 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_15225ad6 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_14c85b74 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_6c585e56 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_d1912758 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_91e6cf93 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_1fe9bb8f {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_n1g98p2ebzq9_0c5aa883 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_n1g98p2ebzq9_14b7de24 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_n1g98p2ebzq9_f870a033 {
        @Allocation { source = "e_n1g98p2ebzq9"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_n1g98p2ebzq9_c179b56a {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_n1g98p2ebzq9_927ec3ec {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_n1g98p2ebzq9_6a71686a {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_n1g98p2ebzq9_2d07127a {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_n1g98p2ebzq9_f431b52c {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_n1r3d64q00nf_eeeeec74 {
        @Allocation { source = "e_n1r3d64q00nf"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_n1sdaedj52ks_4f33d634 {
        @Allocation { source = "e_n1sdaedj52ks"; target = "e_g9m1bh0h3dnz"; targetPath = "scripts/viewer-data.ts"; targetSymbol = "scripts/viewer-data"; }
    }
    allocation a_e_n6g1mr7qxdah_8d2004e3 {
        @Allocation { source = "e_n6g1mr7qxdah"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_n6w81bvmce4d_5f9f519e {
        @Allocation { source = "e_n6w81bvmce4d"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_ncrntmdpzq1g_740ef3f8 {
        @Allocation { source = "e_ncrntmdpzq1g"; target = "e_2mc3enfk6y38"; targetPath = "scripts/package-targets.ts"; targetSymbol = "scripts/package-targets"; }
    }
    allocation a_e_ngfr13dgh5jz_086e5475 {
        @Allocation { source = "e_ngfr13dgh5jz"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_nh5j07apgw8g_d0938b61 {
        @Allocation { source = "e_nh5j07apgw8g"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_nj175fjhb2j0_6c1d3072 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_88451103 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_1a393eb3 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_18d6be1a {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_nj175fjhb2j0_50dfdc2f {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_nj175fjhb2j0_c8ba2c8c {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_440a2d34 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_725640bd {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_9efa69f5 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_1f7de515 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_78e98478 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_3b331676 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_431940b4 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_1a9acde8 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_nj175fjhb2j0_d867d25e {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_e03e264a {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_c10c6d61 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/markdown/{plugin,preview}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_94cdddc9 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_b03274fa {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_5ad94e61 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_3d9f753b {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_8153f92c {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_nj175fjhb2j0_12ac286d {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_nj175fjhb2j0_2bf5f6f0 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_5eda9a4d {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_c7063f60 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_193bc895 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_15225ad6 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_14c85b74 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_6c585e56 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_d1912758 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_91e6cf93 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_1fe9bb8f {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_07a4c1ef {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/markdown/**"; }
    }
    allocation a_e_nj175fjhb2j0_0c5aa883 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_nj175fjhb2j0_14b7de24 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_nj175fjhb2j0_f870a033 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_nj175fjhb2j0_c179b56a {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_nj175fjhb2j0_927ec3ec {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_nj175fjhb2j0_6a71686a {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_nj175fjhb2j0_48c97aa8 {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_nj175fjhb2j0_2d07127a {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_nj175fjhb2j0_f431b52c {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_njtzr1ntd5da_1e31d88c {
        @Allocation { source = "e_njtzr1ntd5da"; target = "e_stn289pby631"; targetPath = "crates/sysml-core/src/parser/mod.rs"; targetSymbol = "crates::sysml-core::parser"; }
    }
    allocation a_e_nksq2n4gbzb8_36cc9660 {
        @Allocation { source = "e_nksq2n4gbzb8"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_nm8f8wgp4n4r_22ec104d {
        @Allocation { source = "e_nm8f8wgp4n4r"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_nmvmptregm2b_905833c2 {
        @Allocation { source = "e_nmvmptregm2b"; target = "e_kfd99aqab8z5"; targetPath = "crates/sysml-core/src/edit/text.rs"; targetSymbol = "crates::sysml-core::edit::text"; }
    }
    allocation a_e_nqczp0mhrner_c1dcaef9 {
        @Allocation { source = "e_nqczp0mhrner"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_nr1tnak7tfk0_1395fe3c {
        @Allocation { source = "e_nr1tnak7tfk0"; target = "e_j80ha810zbnf"; targetPath = "crates/sysml-core/src/ids/sidecar.rs"; targetSymbol = "crates::sysml-core::ids::sidecar"; }
    }
    allocation a_e_nrp1k2dvga4v_01f2cd96 {
        @Allocation { source = "e_nrp1k2dvga4v"; target = "e_a25a2ap0f26h"; targetPath = "src/shared/edit/relationship-kinds.ts"; targetSymbol = "src/shared/edit/relationship-kinds"; }
    }
    allocation a_e_nss4w143t504_01b31245 {
        @Allocation { source = "e_nss4w143t504"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_nss4w143t504_7c4f4940 {
        @Allocation { source = "e_nss4w143t504"; targetGlob = "scripts/{check-vsix,gallery-viewer,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_nss4w143t504_ec90a8ea {
        @Allocation { source = "e_nss4w143t504"; targetGlob = "scripts/{gallery-add,gallery-build,gallery-lib,viewer-data}.ts"; }
    }
    allocation a_e_nss4w143t504_1c5ea0a9 {
        @Allocation { source = "e_nss4w143t504"; targetGlob = "scripts/{install,test-install}.sh"; }
    }
    allocation a_e_nss4w143t504_b5f48eb7 {
        @Allocation { source = "e_nss4w143t504"; targetGlob = "src/webview/viewer/{data,load,levels,router}.ts"; }
    }
    allocation a_e_nss4w143t504_fe4f1a35 {
        @Allocation { source = "e_nss4w143t504"; targetGlob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
    }
    allocation a_e_nss4w143t504_f8ff985c {
        @Allocation { source = "e_nss4w143t504"; target = "e_11jzhpqfbph4"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_nss4w143t504_d433052b {
        @Allocation { source = "e_nss4w143t504"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_nss4w143t504_0340494b {
        @Allocation { source = "e_nss4w143t504"; target = "e_ysc2nfmhfaas"; targetPath = "scripts/dev.sh"; targetSymbol = "scripts/dev.sh"; }
    }
    allocation a_e_ntez0v8tn5q3_564e7354 {
        @Allocation { source = "e_ntez0v8tn5q3"; target = "e_qvxyy074v29d"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session"; }
    }
    allocation a_e_nwdqmhhzjs89_8b5a4a60 {
        @Allocation { source = "e_nwdqmhhzjs89"; target = "e_vf80b8qvd3k0"; targetPath = "src/webview/markdown/serial.ts"; targetSymbol = "src/webview/markdown/serial"; }
    }
    allocation a_e_nx8202r6abmc_0bfaaa41 {
        @Allocation { source = "e_nx8202r6abmc"; target = "e_12v9xd00e4qr"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_nxb80qry2z6f_23108e47 {
        @Allocation { source = "e_nxb80qry2z6f"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_nxkh1yshvb6k_fbb7fab4 {
        @Allocation { source = "e_nxkh1yshvb6k"; target = "e_fn7qdq3zw0q3"; targetPath = "src/requirements/matrix-attributes.ts"; targetSymbol = "src/requirements/matrix-attributes"; }
    }
    allocation a_e_nxkh1yshvb6k_c0f62030 {
        @Allocation { source = "e_nxkh1yshvb6k"; target = "e_gfn87jdsbk2y"; targetPath = "src/requirements/matrix.ts"; targetSymbol = "src/requirements/matrix"; }
    }
    allocation a_e_ny6yp82k9e16_ac5771e5 {
        @Allocation { source = "e_ny6yp82k9e16"; target = "e_0qvbk6res4f2"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids"; }
    }
    allocation a_e_nzmwav7wz35f_f986f134 {
        @Allocation { source = "e_nzmwav7wz35f"; target = "e_gb183nwa9ypd"; targetPath = "src/diagram/crossing-store.ts"; targetSymbol = "src/diagram/crossing-store"; }
    }
    allocation a_e_p05t4f4cd41s_36cc9660 {
        @Allocation { source = "e_p05t4f4cd41s"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_p05t4f4cd41s_e4f73650 {
        @Allocation { source = "e_p05t4f4cd41s"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_p231s420pjn2_cb82329a {
        @Allocation { source = "e_p231s420pjn2"; target = "e_e6g5zxaxjzsf"; targetPath = "crates/sysml-core/src/tools/dodaf_tables.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_tables"; }
    }
    allocation a_e_p7jg3mp6ffdx_23108e47 {
        @Allocation { source = "e_p7jg3mp6ffdx"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_p8bt0gqwyd88_6f1c0240 {
        @Allocation { source = "e_p8bt0gqwyd88"; target = "e_zhscwh85p6q1"; targetPath = "src/webview/diagram/lasso.ts"; targetSymbol = "src/webview/diagram/lasso"; }
    }
    allocation a_e_pd010zahzb4e_54710faf {
        @Allocation { source = "e_pd010zahzb4e"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_pd8waf772a7h_ba625221 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_pd8waf772a7h_feda391b {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_pd8waf772a7h_50571f54 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_pd8waf772a7h_77b0ed7c {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_pd8waf772a7h_9e21b89a {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_pd8waf772a7h_5f9f519e {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_pd8waf772a7h_67858fe5 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_pd8waf772a7h_7e2509f1 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_pd8waf772a7h_5bf660cb {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_pd8waf772a7h_29bfab5a {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_pd8waf772a7h_aa29d463 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_pd8waf772a7h_497f03bb {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_pd8waf772a7h_eb0bd847 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_pd8waf772a7h_d6472b95 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_pd8waf772a7h_9c35ca38 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_pd8waf772a7h_1d9a701e {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_pd8waf772a7h_55b2ad54 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_pd8waf772a7h_dcc97c9a {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_pd8waf772a7h_99d58584 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_pd8waf772a7h_2962ba5a {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_pd8waf772a7h_1fdbfcd8 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_pd8waf772a7h_c3f91ab9 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_pd8waf772a7h_c5fae75f {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_pd8waf772a7h_4a847086 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_pd8waf772a7h_6c1d3072 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_pd8waf772a7h_88451103 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_pd8waf772a7h_1a393eb3 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_pd8waf772a7h_18d6be1a {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_pd8waf772a7h_50dfdc2f {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_pd8waf772a7h_c8ba2c8c {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_pd8waf772a7h_440a2d34 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_pd8waf772a7h_725640bd {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_pd8waf772a7h_9efa69f5 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_pd8waf772a7h_1f7de515 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_pd8waf772a7h_78e98478 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_pd8waf772a7h_3b331676 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_pd8waf772a7h_431940b4 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_pd8waf772a7h_1a9acde8 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_pd8waf772a7h_d867d25e {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_pd8waf772a7h_e03e264a {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_pd8waf772a7h_94cdddc9 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_pd8waf772a7h_b03274fa {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_pd8waf772a7h_5ad94e61 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_pd8waf772a7h_3d9f753b {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_pd8waf772a7h_8153f92c {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_pd8waf772a7h_12ac286d {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_pd8waf772a7h_2bf5f6f0 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_pd8waf772a7h_5eda9a4d {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_pd8waf772a7h_c7063f60 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_pd8waf772a7h_193bc895 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_pd8waf772a7h_15225ad6 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_pd8waf772a7h_14c85b74 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_pd8waf772a7h_6c585e56 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_pd8waf772a7h_d1912758 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_pd8waf772a7h_91e6cf93 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_pd8waf772a7h_1fe9bb8f {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_pd8waf772a7h_0c5aa883 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_pd8waf772a7h_14b7de24 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_pd8waf772a7h_f870a033 {
        @Allocation { source = "e_pd8waf772a7h"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_pd8waf772a7h_c179b56a {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_pd8waf772a7h_927ec3ec {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_pd8waf772a7h_7f7dd286 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_pd8waf772a7h_c5e687bb {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_pd8waf772a7h_6a71686a {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_pd8waf772a7h_33944e61 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_pd8waf772a7h_d0938b61 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_pd8waf772a7h_bd2217df {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_pd8waf772a7h_e9dd15f7 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_pd8waf772a7h_086e5475 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_pd8waf772a7h_22ec104d {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_pd8waf772a7h_0c9b2a42 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_pd8waf772a7h_f1e6a419 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_pd8waf772a7h_afa47e79 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_pd8waf772a7h_a74eae18 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_pd8waf772a7h_2d07127a {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_pd8waf772a7h_83c058c2 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_pd8waf772a7h_b6cfc0b1 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_pd8waf772a7h_8d2004e3 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_pd8waf772a7h_f431b52c {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_pd8waf772a7h_57019d4c {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_pd8waf772a7h_2200f141 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_pd8waf772a7h_c1dcaef9 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_pd8waf772a7h_36f688bd {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_pepgwhpkbd3y_7c4f4940 {
        @Allocation { source = "e_pepgwhpkbd3y"; targetGlob = "scripts/{check-vsix,gallery-viewer,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_pepgwhpkbd3y_d433052b {
        @Allocation { source = "e_pepgwhpkbd3y"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_pepgwhpkbd3y_0340494b {
        @Allocation { source = "e_pepgwhpkbd3y"; target = "e_ysc2nfmhfaas"; targetPath = "scripts/dev.sh"; targetSymbol = "scripts/dev.sh"; }
    }
    allocation a_e_pfxt13wpqwnn_765df9bd {
        @Allocation { source = "e_pfxt13wpqwnn"; target = "e_tb9tw87xz47k"; targetPath = "crates/sysml-core/src/cst.rs"; targetSymbol = "crates::sysml-core::cst"; }
    }
    allocation a_e_pq2qx2ph155p_f5717984 {
        @Allocation { source = "e_pq2qx2ph155p"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_pqjpmdhyh7b5_e9dd15f7 {
        @Allocation { source = "e_pqjpmdhyh7b5"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_prpfs57x6ag2_e3a94e0c {
        @Allocation { source = "e_prpfs57x6ag2"; target = "e_5w2tkg68hdtn"; targetPath = "src/requirements/document-markdown.ts"; targetSymbol = "src/requirements/document-markdown"; }
    }
    allocation a_e_prpfs57x6ag2_831a0b40 {
        @Allocation { source = "e_prpfs57x6ag2"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_przdrymef6jf_f1e6a419 {
        @Allocation { source = "e_przdrymef6jf"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_pt2v7ea9mfg1_6b490b00 {
        @Allocation { source = "e_pt2v7ea9mfg1"; target = "e_zvdkg78kf64c"; targetPath = "src/webview/diagram/sequence-layout.ts"; targetSymbol = "src/webview/diagram/sequence-layout"; }
    }
    allocation a_e_pv4dnm96ybz2_650375c2 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_9b62c291 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_54365d82 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_5babf68c {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_a1bc1594 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_ba625221 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_feda391b {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_50571f54 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_77b0ed7c {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_9e21b89a {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_5f9f519e {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_67858fe5 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_7e2509f1 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_5bf660cb {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_pv4dnm96ybz2_29bfab5a {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_pv4dnm96ybz2_aa29d463 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_pv4dnm96ybz2_497f03bb {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_pv4dnm96ybz2_eb0bd847 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_pv4dnm96ybz2_d6472b95 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_9c35ca38 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_1d9a701e {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_55b2ad54 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_dcc97c9a {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_99d58584 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_2962ba5a {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_1fdbfcd8 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_c3f91ab9 {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_c5fae75f {
        @Allocation { source = "e_pv4dnm96ybz2"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_pv4dnm96ybz2_7f7dd286 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_pv4dnm96ybz2_c5e687bb {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_pv4dnm96ybz2_33944e61 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_pv4dnm96ybz2_e9dd15f7 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_pv4dnm96ybz2_086e5475 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_pv4dnm96ybz2_54710faf {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_pv4dnm96ybz2_22ec104d {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_pv4dnm96ybz2_23108e47 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_pv4dnm96ybz2_0c9b2a42 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_pv4dnm96ybz2_d068c893 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_pv4dnm96ybz2_a74eae18 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_pv4dnm96ybz2_b6cfc0b1 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_pv4dnm96ybz2_ef4bacef {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_pv4dnm96ybz2_8d2004e3 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_pv4dnm96ybz2_57019d4c {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_pv4dnm96ybz2_c1dcaef9 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_pv4dnm96ybz2_36f688bd {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_pxp1vp5h3jch_552b9ba0 {
        @Allocation { source = "e_pxp1vp5h3jch"; target = "e_x8j72h9yxenq"; targetPath = "scripts/generate-skills.ts"; targetSymbol = "scripts/generate-skills"; }
    }
    allocation a_e_pxqb0cstanz4_0cd7f719 {
        @Allocation { source = "e_pxqb0cstanz4"; targetGlob = "crates/sysml-core/src/{engine,workspace}.rs"; }
    }
    allocation a_e_pyyg99fe1p7g_02a24bc9 {
        @Allocation { source = "e_pyyg99fe1p7g"; targetGlob = "crates/sysml-core/src/{glob,project}.rs"; }
    }
    allocation a_e_pzbtqyq12r84_c51d5d98 {
        @Allocation { source = "e_pzbtqyq12r84"; target = "e_50t8se6qj4pw"; targetPath = "src/tree/filters.ts"; targetSymbol = "src/tree/filters"; }
    }
    allocation a_e_q010pqeqq03j_3379f538 {
        @Allocation { source = "e_q010pqeqq03j"; target = "e_nf1afpypygyn"; targetPath = "crates/sysml-core/src/diagram/migrate.rs"; targetSymbol = "crates::sysml-core::diagram::migrate"; }
    }
    allocation a_e_q36h71cpam6t_47f39bb3 {
        @Allocation { source = "e_q36h71cpam6t"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_q5sb1qpes7wn_c88e4680 {
        @Allocation { source = "e_q5sb1qpes7wn"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_q6rf7xb48er9_bba19540 {
        @Allocation { source = "e_q6rf7xb48er9"; target = "e_2k0jwa4b0301"; targetPath = "src/client/disk-change-notice.ts"; targetSymbol = "src/client/disk-change-notice"; }
    }
    allocation a_e_qahdsq7qanha_d433052b {
        @Allocation { source = "e_qahdsq7qanha"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_qb9abrv4wz0y_ba625221 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_feda391b {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_50571f54 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_77b0ed7c {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_9e21b89a {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_5f9f519e {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_67858fe5 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_7e2509f1 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_5bf660cb {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_qb9abrv4wz0y_29bfab5a {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_qb9abrv4wz0y_aa29d463 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_qb9abrv4wz0y_497f03bb {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_qb9abrv4wz0y_eb0bd847 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_qb9abrv4wz0y_d6472b95 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_9c35ca38 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_1d9a701e {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_55b2ad54 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_dcc97c9a {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_99d58584 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_2962ba5a {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_1fdbfcd8 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_c3f91ab9 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_c5fae75f {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_4a847086 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_qb9abrv4wz0y_6c1d3072 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_88451103 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_1a393eb3 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_18d6be1a {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_qb9abrv4wz0y_50dfdc2f {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_qb9abrv4wz0y_c8ba2c8c {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_440a2d34 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_725640bd {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_9efa69f5 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_1f7de515 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_78e98478 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_3b331676 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_431940b4 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_1a9acde8 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_qb9abrv4wz0y_d867d25e {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_e03e264a {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_94cdddc9 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_b03274fa {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_5ad94e61 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_3d9f753b {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_8153f92c {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_qb9abrv4wz0y_12ac286d {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_qb9abrv4wz0y_2bf5f6f0 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_5eda9a4d {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_c7063f60 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_193bc895 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_qb9abrv4wz0y_0c5aa883 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_qb9abrv4wz0y_14b7de24 {
        @Allocation { source = "e_qb9abrv4wz0y"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_qb9abrv4wz0y_927ec3ec {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_qb9abrv4wz0y_7f7dd286 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_qb9abrv4wz0y_c5e687bb {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_qb9abrv4wz0y_6a71686a {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_qb9abrv4wz0y_33944e61 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_qb9abrv4wz0y_d0938b61 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_qb9abrv4wz0y_bd2217df {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_qb9abrv4wz0y_e9dd15f7 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_qb9abrv4wz0y_086e5475 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_qb9abrv4wz0y_22ec104d {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_qb9abrv4wz0y_0c9b2a42 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_qb9abrv4wz0y_f1e6a419 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_qb9abrv4wz0y_afa47e79 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_qb9abrv4wz0y_a74eae18 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_qb9abrv4wz0y_2d07127a {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_qb9abrv4wz0y_83c058c2 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_qb9abrv4wz0y_b6cfc0b1 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_qb9abrv4wz0y_8d2004e3 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_qb9abrv4wz0y_57019d4c {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_qb9abrv4wz0y_2200f141 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_qb9abrv4wz0y_c1dcaef9 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_qb9abrv4wz0y_36f688bd {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_qmpy3v0k4st4_c88e4680 {
        @Allocation { source = "e_qmpy3v0k4st4"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_qq1cr6gpq2w6_650375c2 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_9b62c291 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_54365d82 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_5babf68c {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_a1bc1594 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_ba625221 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_feda391b {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_50571f54 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_77b0ed7c {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_9e21b89a {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_5f9f519e {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_67858fe5 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_7e2509f1 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_5bf660cb {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_qq1cr6gpq2w6_29bfab5a {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_qq1cr6gpq2w6_aa29d463 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_qq1cr6gpq2w6_497f03bb {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_qq1cr6gpq2w6_eb0bd847 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_qq1cr6gpq2w6_d6472b95 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_9c35ca38 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_1d9a701e {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_55b2ad54 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_dcc97c9a {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_99d58584 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_2962ba5a {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_1fdbfcd8 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_c3f91ab9 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_c5fae75f {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_9c27ac4d {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-physical/src/extract/**"; }
    }
    allocation a_e_qq1cr6gpq2w6_5120e1d0 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_1f404b22 {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-physical/src/{config,library,lib}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_fc68adbe {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-physical/src/{run,tools}.rs"; }
    }
    allocation a_e_qq1cr6gpq2w6_ac5771e5 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_0qvbk6res4f2"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids"; }
    }
    allocation a_e_qq1cr6gpq2w6_7f7dd286 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_qq1cr6gpq2w6_c5e687bb {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_qq1cr6gpq2w6_84180b7d {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_qq1cr6gpq2w6_33944e61 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_qq1cr6gpq2w6_e9dd15f7 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_qq1cr6gpq2w6_086e5475 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_qq1cr6gpq2w6_54710faf {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_qq1cr6gpq2w6_22ec104d {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_qq1cr6gpq2w6_23108e47 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_qq1cr6gpq2w6_0c9b2a42 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_qq1cr6gpq2w6_d068c893 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_qq1cr6gpq2w6_a74eae18 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_qq1cr6gpq2w6_50a52025 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_m5yd5rkqb3w7"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_qq1cr6gpq2w6_b6cfc0b1 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_qq1cr6gpq2w6_ef4bacef {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_qq1cr6gpq2w6_8d2004e3 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_qq1cr6gpq2w6_57019d4c {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_qq1cr6gpq2w6_c1dcaef9 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_qq1cr6gpq2w6_36f688bd {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_qraa6tr42z6p_36cc9660 {
        @Allocation { source = "e_qraa6tr42z6p"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_qraa6tr42z6p_e4f73650 {
        @Allocation { source = "e_qraa6tr42z6p"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_qrjypajn4m4b_aa2cce7f {
        @Allocation { source = "e_qrjypajn4m4b"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_qsdj4z8s2wss_9373f7e6 {
        @Allocation { source = "e_qsdj4z8s2wss"; target = "e_tz949h64284w"; targetPath = "crates/sysml-core/src/edit/add_element.rs"; targetSymbol = "crates::sysml-core::edit::add_element"; }
    }
    allocation a_e_qtcmd5nqsw02_3abd84b2 {
        @Allocation { source = "e_qtcmd5nqsw02"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_qvx6kjhxy312_927ec3ec {
        @Allocation { source = "e_qvx6kjhxy312"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_qwa7dnjjs5zd_96de415a {
        @Allocation { source = "e_qwa7dnjjs5zd"; target = "e_9wvfxewnp39j"; targetPath = "src/dodaf/commands.ts"; targetSymbol = "src/dodaf/commands"; }
    }
    allocation a_e_qy6v8me53r2m_7da495e0 {
        @Allocation { source = "e_qy6v8me53r2m"; target = "e_51he6b7k019p"; targetPath = "src/client/format-commands.ts"; targetSymbol = "src/client/format-commands"; }
    }
    allocation a_e_qy6v8me53r2m_45154928 {
        @Allocation { source = "e_qy6v8me53r2m"; target = "e_f2aqfft8qphs"; targetPath = "src/client/format-host.ts"; targetSymbol = "src/client/format-host"; }
    }
    allocation a_e_r17ce04w2vqb_f4f30495 {
        @Allocation { source = "e_r17ce04w2vqb"; target = "e_bnn57xty9ea5"; targetPath = "crates/sysml-physical/src/alloc.rs"; targetSymbol = "crates::sysml-physical::alloc"; }
    }
    allocation a_e_r2a6dbwy4ejf_b0b8b5ea {
        @Allocation { source = "e_r2a6dbwy4ejf"; target = "e_9s1zg2addbkv"; targetPath = "crates/sysml-core/src/tools/package_tools.rs"; targetSymbol = "crates::sysml-core::tools::package_tools"; }
    }
    allocation a_e_r2spfrz7x000_698a79dc {
        @Allocation { source = "e_r2spfrz7x000"; target = "e_1gezgtvpkfar"; targetPath = "src/diagnostics/diagram-publisher.ts"; targetSymbol = "src/diagnostics/diagram-publisher"; }
    }
    allocation a_e_r5exyxqza1rs_fbfff860 {
        @Allocation { source = "e_r5exyxqza1rs"; target = "e_apf5pk1t4mpq"; targetPath = "crates/sysml-core/src/edit/diagrams.rs"; targetSymbol = "crates::sysml-core::edit::diagrams"; }
    }
    allocation a_e_r72wcz6as82f_f5717984 {
        @Allocation { source = "e_r72wcz6as82f"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_rdsp1n6nsdjt_366878d2 {
        @Allocation { source = "e_rdsp1n6nsdjt"; target = "e_08wk5prevjq7"; targetPath = "src/dodaf/command-flow.ts"; targetSymbol = "src/dodaf/command-flow"; }
    }
    allocation a_e_rdsp1n6nsdjt_96de415a {
        @Allocation { source = "e_rdsp1n6nsdjt"; target = "e_9wvfxewnp39j"; targetPath = "src/dodaf/commands.ts"; targetSymbol = "src/dodaf/commands"; }
    }
    allocation a_e_re0gshgx2t55_aa52ffa0 {
        @Allocation { source = "e_re0gshgx2t55"; target = "e_jnweyka1zgqk"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_rjgc6gfbxz6v_50dfdc2f {
        @Allocation { source = "e_rjgc6gfbxz6v"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_rjgc6gfbxz6v_c8ba2c8c {
        @Allocation { source = "e_rjgc6gfbxz6v"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_rkws225nx6hv_47f39bb3 {
        @Allocation { source = "e_rkws225nx6hv"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_rnpswde5nxy9_83c058c2 {
        @Allocation { source = "e_rnpswde5nxy9"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_rq59hxye7e1c_9c35ca38 {
        @Allocation { source = "e_rq59hxye7e1c"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_rtdh1z490anv_1fa217b0 {
        @Allocation { source = "e_rtdh1z490anv"; target = "e_6ydv2x0ajy6x"; targetPath = "src/diagram/route-fit.ts"; targetSymbol = "src/diagram/route-fit"; }
    }
    allocation a_e_rwvdw4xt4x69_650375c2 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_9b62c291 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_54365d82 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_5babf68c {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_a1bc1594 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_ba625221 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_feda391b {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_50571f54 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_77b0ed7c {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_9e21b89a {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_5f9f519e {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_67858fe5 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_7e2509f1 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_5bf660cb {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_rwvdw4xt4x69_29bfab5a {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_rwvdw4xt4x69_aa29d463 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_rwvdw4xt4x69_497f03bb {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_rwvdw4xt4x69_eb0bd847 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_rwvdw4xt4x69_d6472b95 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_9c35ca38 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_1d9a701e {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_55b2ad54 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_dcc97c9a {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_99d58584 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_2962ba5a {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_1fdbfcd8 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_c3f91ab9 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_c5fae75f {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_rwvdw4xt4x69_6c1d3072 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_88451103 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_1a393eb3 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_18d6be1a {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_rwvdw4xt4x69_50dfdc2f {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_rwvdw4xt4x69_c8ba2c8c {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_440a2d34 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_725640bd {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_9efa69f5 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_1f7de515 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_78e98478 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_3b331676 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_431940b4 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_1a9acde8 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_rwvdw4xt4x69_d867d25e {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_e03e264a {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_94cdddc9 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_b03274fa {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_5ad94e61 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_3d9f753b {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_8153f92c {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_rwvdw4xt4x69_12ac286d {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_rwvdw4xt4x69_2bf5f6f0 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_5eda9a4d {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_c7063f60 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_193bc895 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_rwvdw4xt4x69_0c5aa883 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_rwvdw4xt4x69_14b7de24 {
        @Allocation { source = "e_rwvdw4xt4x69"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_rwvdw4xt4x69_927ec3ec {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_rwvdw4xt4x69_7f7dd286 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_rwvdw4xt4x69_c5e687bb {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_rwvdw4xt4x69_6a71686a {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_rwvdw4xt4x69_33944e61 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_rwvdw4xt4x69_e9dd15f7 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_rwvdw4xt4x69_086e5475 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_rwvdw4xt4x69_54710faf {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_rwvdw4xt4x69_22ec104d {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_rwvdw4xt4x69_23108e47 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_rwvdw4xt4x69_0c9b2a42 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_rwvdw4xt4x69_d068c893 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_rwvdw4xt4x69_a74eae18 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_rwvdw4xt4x69_2d07127a {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_rwvdw4xt4x69_b6cfc0b1 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_rwvdw4xt4x69_ef4bacef {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_rwvdw4xt4x69_8d2004e3 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_rwvdw4xt4x69_57019d4c {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_rwvdw4xt4x69_c1dcaef9 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_rwvdw4xt4x69_36f688bd {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_rxhz4qzdgfr0_b63625e6 {
        @Allocation { source = "e_rxhz4qzdgfr0"; target = "e_pnffd3bc5am9"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit"; }
    }
    allocation a_e_ry1atx0yx8tc_26432a98 {
        @Allocation { source = "e_ry1atx0yx8tc"; target = "e_453bdcqzcjyh"; targetPath = "src/shared/edit/delete-impact.ts"; targetSymbol = "src/shared/edit/delete-impact"; }
    }
    allocation a_e_s13q68ea11ee_b63625e6 {
        @Allocation { source = "e_s13q68ea11ee"; target = "e_pnffd3bc5am9"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit"; }
    }
    allocation a_e_s19p96dtf5tp_d1c33fdb {
        @Allocation { source = "e_s19p96dtf5tp"; target = "e_wyb613twhy1k"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless"; }
    }
    allocation a_e_s46ddswpzg52_36cc9660 {
        @Allocation { source = "e_s46ddswpzg52"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_s46ddswpzg52_e4f73650 {
        @Allocation { source = "e_s46ddswpzg52"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_s4bfh53sxxh1_69aa844c {
        @Allocation { source = "e_s4bfh53sxxh1"; target = "e_76845dysqv5p"; targetPath = "src/tree/new-entry-flow.ts"; targetSymbol = "src/tree/new-entry-flow"; }
    }
    allocation a_e_s4bfh53sxxh1_ca697320 {
        @Allocation { source = "e_s4bfh53sxxh1"; target = "e_ygecab4by7j5"; targetPath = "src/tree/new-entry.ts"; targetSymbol = "src/tree/new-entry"; }
    }
    allocation a_e_s55b424wzxtj_71ad71c9 {
        @Allocation { source = "e_s55b424wzxtj"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_s55b424wzxtj_f1bedda1 {
        @Allocation { source = "e_s55b424wzxtj"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_s55b424wzxtj_9a764048 {
        @Allocation { source = "e_s55b424wzxtj"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_s55b424wzxtj_ddeff76a {
        @Allocation { source = "e_s55b424wzxtj"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_s55b424wzxtj_95f2e2b0 {
        @Allocation { source = "e_s55b424wzxtj"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_s55b424wzxtj_ea056448 {
        @Allocation { source = "e_s55b424wzxtj"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_s55b424wzxtj_bdbc4b00 {
        @Allocation { source = "e_s55b424wzxtj"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_s5kpxm5xehzb_ba625221 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_feda391b {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_50571f54 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_77b0ed7c {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_9e21b89a {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_5f9f519e {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_67858fe5 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_7e2509f1 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_5bf660cb {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_s5kpxm5xehzb_29bfab5a {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_s5kpxm5xehzb_aa29d463 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_s5kpxm5xehzb_497f03bb {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_s5kpxm5xehzb_eb0bd847 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_s5kpxm5xehzb_d6472b95 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_9c35ca38 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_1d9a701e {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_55b2ad54 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_dcc97c9a {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_99d58584 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_2962ba5a {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_1fdbfcd8 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_c3f91ab9 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_c5fae75f {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_4a847086 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_s5kpxm5xehzb_6c1d3072 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_88451103 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_1a393eb3 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_18d6be1a {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_s5kpxm5xehzb_50dfdc2f {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_s5kpxm5xehzb_c8ba2c8c {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_440a2d34 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_725640bd {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_9efa69f5 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_1f7de515 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_78e98478 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_3b331676 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_431940b4 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_1a9acde8 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_s5kpxm5xehzb_d867d25e {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_e03e264a {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_94cdddc9 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_b03274fa {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_5ad94e61 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_3d9f753b {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_8153f92c {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_s5kpxm5xehzb_12ac286d {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_s5kpxm5xehzb_2bf5f6f0 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_5eda9a4d {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_c7063f60 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_193bc895 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_s5kpxm5xehzb_0c5aa883 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_s5kpxm5xehzb_14b7de24 {
        @Allocation { source = "e_s5kpxm5xehzb"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_s5kpxm5xehzb_927ec3ec {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_s5kpxm5xehzb_7f7dd286 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_s5kpxm5xehzb_c5e687bb {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_s5kpxm5xehzb_6a71686a {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_s5kpxm5xehzb_33944e61 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_s5kpxm5xehzb_d0938b61 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_s5kpxm5xehzb_bd2217df {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_s5kpxm5xehzb_e9dd15f7 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_s5kpxm5xehzb_086e5475 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_s5kpxm5xehzb_22ec104d {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_s5kpxm5xehzb_0c9b2a42 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_s5kpxm5xehzb_f1e6a419 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_s5kpxm5xehzb_afa47e79 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_s5kpxm5xehzb_a74eae18 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_s5kpxm5xehzb_2d07127a {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_s5kpxm5xehzb_83c058c2 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_s5kpxm5xehzb_b6cfc0b1 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_s5kpxm5xehzb_8d2004e3 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_s5kpxm5xehzb_57019d4c {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_s5kpxm5xehzb_2200f141 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_s5kpxm5xehzb_c1dcaef9 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_s5kpxm5xehzb_36f688bd {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_s9pafvmgcc2t_c179b56a {
        @Allocation { source = "e_s9pafvmgcc2t"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_sbpxb50zdber_fc68adbe {
        @Allocation { source = "e_sbpxb50zdber"; targetGlob = "crates/sysml-physical/src/{run,tools}.rs"; }
    }
    allocation a_e_sc0kxvr1yyyq_a74eae18 {
        @Allocation { source = "e_sc0kxvr1yyyq"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_scf5wryqjjmt_ba2c1039 {
        @Allocation { source = "e_scf5wryqjjmt"; target = "e_8vehqj8k075e"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock"; }
    }
    allocation a_e_sd4vb8hm96es_cbe7ce16 {
        @Allocation { source = "e_sd4vb8hm96es"; target = "e_wn6s0xvm7p6q"; targetPath = "src/webview/viewer/details.ts"; targetSymbol = "src/webview/viewer/details"; }
    }
    allocation a_e_sd8k8bgnhhdq_23108e47 {
        @Allocation { source = "e_sd8k8bgnhhdq"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_sdtbhm6jdc3x_927ec3ec {
        @Allocation { source = "e_sdtbhm6jdc3x"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_sf805em8je27_e4805c0f {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_sf805em8je27_6c1d3072 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_sf805em8je27_88451103 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_sf805em8je27_1a393eb3 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_sf805em8je27_18d6be1a {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_sf805em8je27_50dfdc2f {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_sf805em8je27_c8ba2c8c {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_sf805em8je27_440a2d34 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_sf805em8je27_725640bd {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_sf805em8je27_9efa69f5 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_sf805em8je27_1f7de515 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_sf805em8je27_78e98478 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_sf805em8je27_3b331676 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_sf805em8je27_431940b4 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_sf805em8je27_1a9acde8 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_sf805em8je27_d867d25e {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_sf805em8je27_e03e264a {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_sf805em8je27_71ad71c9 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_sf805em8je27_f1bedda1 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_sf805em8je27_94cdddc9 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_sf805em8je27_b03274fa {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_sf805em8je27_5ad94e61 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_sf805em8je27_3d9f753b {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_sf805em8je27_8153f92c {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_sf805em8je27_12ac286d {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_sf805em8je27_2bf5f6f0 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_sf805em8je27_42d7999a {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_sf805em8je27_5eda9a4d {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_sf805em8je27_c7063f60 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_sf805em8je27_193bc895 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_sf805em8je27_15225ad6 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_sf805em8je27_14c85b74 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_sf805em8je27_6c585e56 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_sf805em8je27_d1912758 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_sf805em8je27_91e6cf93 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_sf805em8je27_1fe9bb8f {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_sf805em8je27_0c5aa883 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_sf805em8je27_14b7de24 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_sf805em8je27_f870a033 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_sf805em8je27_9a764048 {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_sf805em8je27_ddeff76a {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_sf805em8je27_c179b56a {
        @Allocation { source = "e_sf805em8je27"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_sf805em8je27_927ec3ec {
        @Allocation { source = "e_sf805em8je27"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_sf805em8je27_95f2e2b0 {
        @Allocation { source = "e_sf805em8je27"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_sf805em8je27_6a71686a {
        @Allocation { source = "e_sf805em8je27"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_sf805em8je27_ea056448 {
        @Allocation { source = "e_sf805em8je27"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_sf805em8je27_bdbc4b00 {
        @Allocation { source = "e_sf805em8je27"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_sf805em8je27_2d07127a {
        @Allocation { source = "e_sf805em8je27"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_sf805em8je27_f431b52c {
        @Allocation { source = "e_sf805em8je27"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_sf805em8je27_aa2cce7f {
        @Allocation { source = "e_sf805em8je27"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_sgw6wagtmpwt_a74eae18 {
        @Allocation { source = "e_sgw6wagtmpwt"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_sh6vb10aate1_09f389ce {
        @Allocation { source = "e_sh6vb10aate1"; targetGlob = "src/agent-tools/{ui-tools,ui-support}.ts"; }
    }
    allocation a_e_shstqk4e2xtw_af51c073 {
        @Allocation { source = "e_shstqk4e2xtw"; target = "e_awj7b3t4nqnq"; targetPath = ".github/workflows/deploy-branch-only.yml"; targetSymbol = ".github/workflows/deploy-branch-only.yml"; }
    }
    allocation a_e_sjgjdfngkn71_ba625221 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_feda391b {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_50571f54 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_77b0ed7c {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_9e21b89a {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_5f9f519e {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_67858fe5 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_7e2509f1 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_5bf660cb {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_sjgjdfngkn71_29bfab5a {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_sjgjdfngkn71_aa29d463 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_sjgjdfngkn71_497f03bb {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_sjgjdfngkn71_eb0bd847 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_sjgjdfngkn71_d6472b95 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_9c35ca38 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_1d9a701e {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_55b2ad54 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_dcc97c9a {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_99d58584 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_2962ba5a {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_1fdbfcd8 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_c3f91ab9 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_c5fae75f {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_4a847086 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_sjgjdfngkn71_6c1d3072 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_88451103 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_1a393eb3 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_18d6be1a {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_sjgjdfngkn71_50dfdc2f {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_sjgjdfngkn71_c8ba2c8c {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_440a2d34 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_725640bd {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_9efa69f5 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_1f7de515 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_78e98478 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_3b331676 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_431940b4 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_1a9acde8 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_sjgjdfngkn71_d867d25e {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_e03e264a {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_94cdddc9 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_b03274fa {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_5ad94e61 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_3d9f753b {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_8153f92c {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_sjgjdfngkn71_12ac286d {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_sjgjdfngkn71_2bf5f6f0 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_5eda9a4d {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_c7063f60 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_193bc895 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_15225ad6 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_14c85b74 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_6c585e56 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_d1912758 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_91e6cf93 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_1fe9bb8f {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_sjgjdfngkn71_0c5aa883 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_sjgjdfngkn71_14b7de24 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_sjgjdfngkn71_f870a033 {
        @Allocation { source = "e_sjgjdfngkn71"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_sjgjdfngkn71_c179b56a {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_sjgjdfngkn71_927ec3ec {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_sjgjdfngkn71_7f7dd286 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_sjgjdfngkn71_c5e687bb {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_sjgjdfngkn71_6a71686a {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_sjgjdfngkn71_33944e61 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_sjgjdfngkn71_d0938b61 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_sjgjdfngkn71_bd2217df {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_sjgjdfngkn71_e9dd15f7 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_sjgjdfngkn71_086e5475 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_sjgjdfngkn71_22ec104d {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_sjgjdfngkn71_0c9b2a42 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_sjgjdfngkn71_f1e6a419 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_sjgjdfngkn71_afa47e79 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_sjgjdfngkn71_a74eae18 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_sjgjdfngkn71_2d07127a {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_sjgjdfngkn71_83c058c2 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_sjgjdfngkn71_b6cfc0b1 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_sjgjdfngkn71_8d2004e3 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_sjgjdfngkn71_f431b52c {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_sjgjdfngkn71_57019d4c {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_sjgjdfngkn71_2200f141 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_sjgjdfngkn71_c1dcaef9 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_sjgjdfngkn71_36f688bd {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_sjyzx2ej40gd_83c058c2 {
        @Allocation { source = "e_sjyzx2ej40gd"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_sk5x25fmxx3r_086e5475 {
        @Allocation { source = "e_sk5x25fmxx3r"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_sp7yq316h61n_dec51ef6 {
        @Allocation { source = "e_sp7yq316h61n"; target = "e_78wrm1myxqtv"; targetPath = "crates/sysml-core/src/edit/shorthand.rs"; targetSymbol = "crates::sysml-core::edit::shorthand"; }
    }
    allocation a_e_spyp1f7texr3_9c5c1679 {
        @Allocation { source = "e_spyp1f7texr3"; targetGlob = "src/diagram/{agent-guards,agent-service}.ts"; }
    }
    allocation a_e_sr8p7a6df02q_36f688bd {
        @Allocation { source = "e_sr8p7a6df02q"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_ss71ag0cdk4f_ef4bacef {
        @Allocation { source = "e_ss71ag0cdk4f"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_ssrp70p82a1h_aa52ffa0 {
        @Allocation { source = "e_ssrp70p82a1h"; target = "e_jnweyka1zgqk"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_st6n6ptj71e2_7da495e0 {
        @Allocation { source = "e_st6n6ptj71e2"; target = "e_51he6b7k019p"; targetPath = "src/client/format-commands.ts"; targetSymbol = "src/client/format-commands"; }
    }
    allocation a_e_st6n6ptj71e2_45154928 {
        @Allocation { source = "e_st6n6ptj71e2"; target = "e_f2aqfft8qphs"; targetPath = "src/client/format-host.ts"; targetSymbol = "src/client/format-host"; }
    }
    allocation a_e_st6sc9v3bbeq_8c7e41ab {
        @Allocation { source = "e_st6sc9v3bbeq"; target = "e_k2c7x2aspks0"; targetPath = "scripts/test-install.sh"; targetSymbol = "scripts/test-install.sh"; }
    }
    allocation a_e_sth6esa5yz4y_e9dd15f7 {
        @Allocation { source = "e_sth6esa5yz4y"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_str4psqhb5x9_28113b8e {
        @Allocation { source = "e_str4psqhb5x9"; target = "e_87j9bvhk3na2"; targetPath = "src/webview/diagram/guides.ts"; targetSymbol = "src/webview/diagram/guides"; }
    }
    allocation a_e_sv09xwcxv8ve_927ec3ec {
        @Allocation { source = "e_sv09xwcxv8ve"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_sv1186zjwn0f_e1cd1f00 {
        @Allocation { source = "e_sv1186zjwn0f"; target = "e_ed5ssjb4jrq9"; targetPath = "src/dodaf/checks.ts"; targetSymbol = "src/dodaf/checks"; }
    }
    allocation a_e_svemp6dsgm52_a133c8b7 {
        @Allocation { source = "e_svemp6dsgm52"; target = "e_jv13aw60dy5b"; targetPath = "crates/sysml-physical/src/config.rs"; targetSymbol = "crates::sysml-physical::config"; }
    }
    allocation a_e_svphq0vhvw3f_aa52ffa0 {
        @Allocation { source = "e_svphq0vhvw3f"; target = "e_jnweyka1zgqk"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_swcetpnjzahj_55b2ad54 {
        @Allocation { source = "e_swcetpnjzahj"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_swthm5envszt_38e4a820 {
        @Allocation { source = "e_swthm5envszt"; target = "e_sptj43qhztsj"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout"; }
    }
    allocation a_e_sxxsz1c0w18h_a74eae18 {
        @Allocation { source = "e_sxxsz1c0w18h"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_t0bxavstkysh_c2a62805 {
        @Allocation { source = "e_t0bxavstkysh"; targetGlob = "src/requirements/{matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_t0zyvgzqnm59_5fcb9650 {
        @Allocation { source = "e_t0zyvgzqnm59"; targetGlob = "crates/sysml-core/{build.rs,src/snapshot_codec.rs}"; }
    }
    allocation a_e_t1356yhpnv8j_bd2217df {
        @Allocation { source = "e_t1356yhpnv8j"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_t1byjbqh7s40_bd2217df {
        @Allocation { source = "e_t1byjbqh7s40"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_t260909zn63w_8cc5a3f8 {
        @Allocation { source = "e_t260909zn63w"; target = "e_d88aggg79gbe"; targetPath = "src/client/restart-policy.ts"; targetSymbol = "src/client/restart-policy"; }
    }
    allocation a_e_t260909zn63w_148da5a8 {
        @Allocation { source = "e_t260909zn63w"; target = "e_kk86cw92bzgh"; targetPath = "src/client/supervisor.ts"; targetSymbol = "src/client/supervisor"; }
    }
    allocation a_e_t260909zn63w_1b7790db {
        @Allocation { source = "e_t260909zn63w"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_t28jnx0wbb2b_02d03a10 {
        @Allocation { source = "e_t28jnx0wbb2b"; target = "e_3hhrqzs5dv58"; targetPath = "src/diagram/lane-plan.ts"; targetSymbol = "src/diagram/lane-plan"; }
    }
    allocation a_e_t2etvpmnden3_07d20aa0 {
        @Allocation { source = "e_t2etvpmnden3"; target = "e_x3td2hh3e8yb"; targetPath = "src/diagnostics/lint-plan.ts"; targetSymbol = "src/diagnostics/lint-plan"; }
    }
    allocation a_e_t2qzykdqcm0v_aa52ffa0 {
        @Allocation { source = "e_t2qzykdqcm0v"; target = "e_jnweyka1zgqk"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_t2qzykdqcm0v_3ac1c3c8 {
        @Allocation { source = "e_t2qzykdqcm0v"; target = "e_xwqp312gnbfh"; targetPath = "src/diagram/new-diagram.ts"; targetSymbol = "src/diagram/new-diagram"; }
    }
    allocation a_e_t4a0mbedezpg_eeeeec74 {
        @Allocation { source = "e_t4a0mbedezpg"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_t4a8drw3hqk1_154babf8 {
        @Allocation { source = "e_t4a8drw3hqk1"; target = "e_qb7pwdz63bve"; targetPath = "src/client/project-commands.ts"; targetSymbol = "src/client/project-commands"; }
    }
    allocation a_e_t62yeyvtfkaf_6a0fb616 {
        @Allocation { source = "e_t62yeyvtfkaf"; target = "e_52rpte6g1vpm"; targetPath = "crates/sysml-core/src/edit/move_member.rs"; targetSymbol = "crates::sysml-core::edit::move_member"; }
    }
    allocation a_e_t6ara2qwv35f_eb0bd847 {
        @Allocation { source = "e_t6ara2qwv35f"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_t6ara2qwv35f_a74eae18 {
        @Allocation { source = "e_t6ara2qwv35f"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_t6ara2qwv35f_57019d4c {
        @Allocation { source = "e_t6ara2qwv35f"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_t8cpj8ha67xv_9e92b234 {
        @Allocation { source = "e_t8cpj8ha67xv"; target = "e_gqt8zxwpq4qr"; targetPath = "src/webview/viewer/router.ts"; targetSymbol = "src/webview/viewer/router"; }
    }
    allocation a_e_t8pgbt7pnajd_477f78d8 {
        @Allocation { source = "e_t8pgbt7pnajd"; target = "e_895v0drnxp03"; targetPath = "src/diagram/origins.ts"; targetSymbol = "src/diagram/origins"; }
    }
    allocation a_e_tc5jz2bafxfg_b0ebeabe {
        @Allocation { source = "e_tc5jz2bafxfg"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_tc8zhnf9wb2w_f08569f8 {
        @Allocation { source = "e_tc8zhnf9wb2w"; target = "e_7cqr5vz7dbag"; targetPath = "src/mcp/discovery.ts"; targetSymbol = "src/mcp/discovery"; }
    }
    allocation a_e_tc9tydt0808e_1f7de515 {
        @Allocation { source = "e_tc9tydt0808e"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_tew9bc6ra583_5bc46b00 {
        @Allocation { source = "e_tew9bc6ra583"; target = "e_7w1xp7kpad9s"; targetPath = "src/diagram/outline.ts"; targetSymbol = "src/diagram/outline"; }
    }
    allocation a_e_tfadnnwgee8x_9c27ac4d {
        @Allocation { source = "e_tfadnnwgee8x"; targetGlob = "crates/sysml-physical/src/extract/**"; }
    }
    allocation a_e_tfyxzptxq5w9_b4f52acc {
        @Allocation { source = "e_tfyxzptxq5w9"; target = "e_mcgg015hjrtn"; targetPath = "src/webview/diagram/names.ts"; targetSymbol = "src/webview/diagram/names"; }
    }
    allocation a_e_tj78e64sftc6_440a2d34 {
        @Allocation { source = "e_tj78e64sftc6"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_tm2skadprz1p_36cc9660 {
        @Allocation { source = "e_tm2skadprz1p"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_tm2skadprz1p_e4f73650 {
        @Allocation { source = "e_tm2skadprz1p"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_tmq8kdv2gsfx_f5717984 {
        @Allocation { source = "e_tmq8kdv2gsfx"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_tmvt0dbqcvza_6c1d3072 {
        @Allocation { source = "e_tmvt0dbqcvza"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_tnb3g198rzxr_1a9acde8 {
        @Allocation { source = "e_tnb3g198rzxr"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_tnb3g198rzxr_a1203e92 {
        @Allocation { source = "e_tnb3g198rzxr"; target = "e_xa1xpj7bc7ms"; targetPath = "src/dodaf/render.ts"; targetSymbol = "src/dodaf/render"; }
    }
    allocation a_e_tpv6xe6gr2ms_48c97aa8 {
        @Allocation { source = "e_tpv6xe6gr2ms"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_tqa289qvfted_c179b56a {
        @Allocation { source = "e_tqa289qvfted"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_tr6577zc1ntm_1395fe3c {
        @Allocation { source = "e_tr6577zc1ntm"; target = "e_j80ha810zbnf"; targetPath = "crates/sysml-core/src/ids/sidecar.rs"; targetSymbol = "crates::sysml-core::ids::sidecar"; }
    }
    allocation a_e_tr863hpj9848_0d5e3f86 {
        @Allocation { source = "e_tr863hpj9848"; target = "e_2pxg6ss6mb68"; targetPath = "src/webview/diagram/find.ts"; targetSymbol = "src/webview/diagram/find"; }
    }
    allocation a_e_trc7fg86kss5_e2d8baa0 {
        @Allocation { source = "e_trc7fg86kss5"; target = "e_hr8akrgq5msg"; targetPath = "src/shared/edit/specialize.ts"; targetSymbol = "src/shared/edit/specialize"; }
    }
    allocation a_e_trc7fg86kss5_4b4fce6a {
        @Allocation { source = "e_trc7fg86kss5"; target = "e_rhxr6gvn7y9f"; targetPath = "src/shared/edit/use-case.ts"; targetSymbol = "src/shared/edit/use-case"; }
    }
    allocation a_e_trjzdfm7p96y_e84a7af8 {
        @Allocation { source = "e_trjzdfm7p96y"; target = "e_tb3fwbbehe2a"; targetPath = "src/webview/diagram/path-strip.ts"; targetSymbol = "src/webview/diagram/path-strip"; }
    }
    allocation a_e_tsq53hj5jr08_ef8763de {
        @Allocation { source = "e_tsq53hj5jr08"; target = "e_2nrnm60c9x1d"; targetPath = "src/webview/requirements/selection.ts"; targetSymbol = "src/webview/requirements/selection"; }
    }
    allocation a_e_ttx0ajwdz3ah_603e1024 {
        @Allocation { source = "e_ttx0ajwdz3ah"; target = "e_8b932qf5jy9x"; targetPath = "src/client/project-gate.ts"; targetSymbol = "src/client/project-gate"; }
    }
    allocation a_e_txgwfkp5q0rp_f8ff985c {
        @Allocation { source = "e_txgwfkp5q0rp"; target = "e_11jzhpqfbph4"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_ty7tbhvr969f_36cc9660 {
        @Allocation { source = "e_ty7tbhvr969f"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_ty7tbhvr969f_e4f73650 {
        @Allocation { source = "e_ty7tbhvr969f"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_tzes808f8mhy_0794c5f8 {
        @Allocation { source = "e_tzes808f8mhy"; target = "e_bbqbx91fhe2p"; targetPath = "src/client/model-requests.ts"; targetSymbol = "src/client/model-requests"; }
    }
    allocation a_e_tzes808f8mhy_79463520 {
        @Allocation { source = "e_tzes808f8mhy"; target = "e_p18tecadb91a"; targetPath = "src/client/model-tree.ts"; targetSymbol = "src/client/model-tree"; }
    }
    allocation a_e_v09d81qyfcxr_ba625221 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_feda391b {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_50571f54 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_77b0ed7c {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_9e21b89a {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_5f9f519e {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_67858fe5 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_7e2509f1 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_5bf660cb {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_v09d81qyfcxr_29bfab5a {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_v09d81qyfcxr_aa29d463 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_v09d81qyfcxr_497f03bb {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_v09d81qyfcxr_eb0bd847 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_v09d81qyfcxr_d6472b95 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_9c35ca38 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_1d9a701e {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_55b2ad54 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_dcc97c9a {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_99d58584 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_2962ba5a {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_1fdbfcd8 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_c3f91ab9 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_c5fae75f {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_4a847086 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_v09d81qyfcxr_6c1d3072 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_88451103 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_1a393eb3 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_18d6be1a {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_v09d81qyfcxr_50dfdc2f {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_v09d81qyfcxr_c8ba2c8c {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_440a2d34 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_725640bd {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_9efa69f5 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_1f7de515 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_78e98478 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_3b331676 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_431940b4 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_1a9acde8 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_v09d81qyfcxr_d867d25e {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_e03e264a {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_94cdddc9 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_b03274fa {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_5ad94e61 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_3d9f753b {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_8153f92c {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_v09d81qyfcxr_12ac286d {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_v09d81qyfcxr_2bf5f6f0 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_5eda9a4d {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_c7063f60 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_193bc895 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_v09d81qyfcxr_0c5aa883 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_v09d81qyfcxr_14b7de24 {
        @Allocation { source = "e_v09d81qyfcxr"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_v09d81qyfcxr_927ec3ec {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_v09d81qyfcxr_7f7dd286 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_v09d81qyfcxr_c5e687bb {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_v09d81qyfcxr_6a71686a {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_v09d81qyfcxr_33944e61 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_v09d81qyfcxr_d0938b61 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_v09d81qyfcxr_bd2217df {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_v09d81qyfcxr_e9dd15f7 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_v09d81qyfcxr_086e5475 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_v09d81qyfcxr_22ec104d {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_v09d81qyfcxr_0c9b2a42 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_v09d81qyfcxr_f1e6a419 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_v09d81qyfcxr_afa47e79 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_v09d81qyfcxr_a74eae18 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_v09d81qyfcxr_2d07127a {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_v09d81qyfcxr_83c058c2 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_v09d81qyfcxr_b6cfc0b1 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_v09d81qyfcxr_8d2004e3 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_v09d81qyfcxr_57019d4c {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_v09d81qyfcxr_2200f141 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_v09d81qyfcxr_c1dcaef9 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_v09d81qyfcxr_36f688bd {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_v0fxynwn05yd_47f39bb3 {
        @Allocation { source = "e_v0fxynwn05yd"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_v0hvamsh0akm_983121b4 {
        @Allocation { source = "e_v0hvamsh0akm"; target = "e_59wh1k8zj0f5"; targetPath = "src/diagram/lanes.ts"; targetSymbol = "src/diagram/lanes"; }
    }
    allocation a_e_v0sjhwts5whs_ba625221 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_feda391b {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_50571f54 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_77b0ed7c {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_9e21b89a {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_5f9f519e {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_67858fe5 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_7e2509f1 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_5bf660cb {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_v0sjhwts5whs_29bfab5a {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_v0sjhwts5whs_aa29d463 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_v0sjhwts5whs_497f03bb {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_v0sjhwts5whs_eb0bd847 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_v0sjhwts5whs_d6472b95 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_9c35ca38 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_1d9a701e {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_55b2ad54 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_dcc97c9a {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_99d58584 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_2962ba5a {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_1fdbfcd8 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_c3f91ab9 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_c5fae75f {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_4a847086 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_v0sjhwts5whs_6c1d3072 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_88451103 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_1a393eb3 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_18d6be1a {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_v0sjhwts5whs_50dfdc2f {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_v0sjhwts5whs_c8ba2c8c {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_440a2d34 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_725640bd {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_9efa69f5 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_1f7de515 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_78e98478 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_3b331676 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_431940b4 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_1a9acde8 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_v0sjhwts5whs_d867d25e {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_e03e264a {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_94cdddc9 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_b03274fa {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_5ad94e61 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_3d9f753b {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_8153f92c {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_v0sjhwts5whs_12ac286d {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_v0sjhwts5whs_2bf5f6f0 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_5eda9a4d {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_c7063f60 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_193bc895 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_v0sjhwts5whs_0c5aa883 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_v0sjhwts5whs_14b7de24 {
        @Allocation { source = "e_v0sjhwts5whs"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_v0sjhwts5whs_927ec3ec {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_v0sjhwts5whs_7f7dd286 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_v0sjhwts5whs_c5e687bb {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_v0sjhwts5whs_6a71686a {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_v0sjhwts5whs_33944e61 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_v0sjhwts5whs_d0938b61 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_v0sjhwts5whs_bd2217df {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_v0sjhwts5whs_e9dd15f7 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_v0sjhwts5whs_086e5475 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_v0sjhwts5whs_22ec104d {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_v0sjhwts5whs_0c9b2a42 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_v0sjhwts5whs_f1e6a419 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_v0sjhwts5whs_afa47e79 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_v0sjhwts5whs_a74eae18 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_v0sjhwts5whs_2d07127a {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_v0sjhwts5whs_83c058c2 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_v0sjhwts5whs_b6cfc0b1 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_v0sjhwts5whs_8d2004e3 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_v0sjhwts5whs_57019d4c {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_v0sjhwts5whs_2200f141 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_v0sjhwts5whs_c1dcaef9 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_v0sjhwts5whs_36f688bd {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_v18ms5qpyd4t_3abd84b2 {
        @Allocation { source = "e_v18ms5qpyd4t"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_v18zsyx17kwa_3da79af2 {
        @Allocation { source = "e_v18zsyx17kwa"; target = "e_3h49n1hvffp7"; targetPath = "crates/sysml-core/src/edit/comment.rs"; targetSymbol = "crates::sysml-core::edit::comment"; }
    }
    allocation a_e_v1bnzzt56tbr_ef4bacef {
        @Allocation { source = "e_v1bnzzt56tbr"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_v1szbfeq268q_03c4f990 {
        @Allocation { source = "e_v1szbfeq268q"; target = "e_pkt29dy8zgcz"; targetPath = "src/shared/edit/duplicate.ts"; targetSymbol = "src/shared/edit/duplicate"; }
    }
    allocation a_e_v1szbfeq268q_1299ae60 {
        @Allocation { source = "e_v1szbfeq268q"; target = "e_s3h8ps3631fy"; targetPath = "src/shared/edit/guard.ts"; targetSymbol = "src/shared/edit/guard"; }
    }
    allocation a_e_v1szbfeq268q_b81ff29c {
        @Allocation { source = "e_v1szbfeq268q"; target = "e_zvefnrqjarvn"; targetPath = "src/shared/edit/insert.ts"; targetSymbol = "src/shared/edit/insert"; }
    }
    allocation a_e_v77hnzhdw4f0_4ecdb14e {
        @Allocation { source = "e_v77hnzhdw4f0"; target = "e_5qrd1znq8v0s"; targetPath = "src/shared/shorthand-parse.ts"; targetSymbol = "src/shared/shorthand-parse"; }
    }
    allocation a_e_v98nzvbjet80_c88e4680 {
        @Allocation { source = "e_v98nzvbjet80"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_vas8w1jsne23_b6cfc0b1 {
        @Allocation { source = "e_vas8w1jsne23"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_vb3rcp5g6yef_95f7f3c8 {
        @Allocation { source = "e_vb3rcp5g6yef"; target = "e_qprwazdqxspq"; targetPath = "src/diagram/build-command.ts"; targetSymbol = "src/diagram/build-command"; }
    }
    allocation a_e_vdrg1cpyaq0w_8a638262 {
        @Allocation { source = "e_vdrg1cpyaq0w"; target = "e_k96qvfqffjxa"; targetPath = "crates/sysml-core/src/edit/duplicate.rs"; targetSymbol = "crates::sysml-core::edit::duplicate"; }
    }
    allocation a_e_vdzhqapx8n15_b6cfc0b1 {
        @Allocation { source = "e_vdzhqapx8n15"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_veed3cytd27f_c7d24c6c {
        @Allocation { source = "e_veed3cytd27f"; target = "e_jb198gr576e5"; targetPath = "crates/sysml-core/src/tools/write.rs"; targetSymbol = "crates::sysml-core::tools::write"; }
    }
    allocation a_e_vffbrkhd6h2x_b6cfc0b1 {
        @Allocation { source = "e_vffbrkhd6h2x"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_vjw2tvq0cm9c_36cc9660 {
        @Allocation { source = "e_vjw2tvq0cm9c"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_vksz56c4b289_eeeeec74 {
        @Allocation { source = "e_vksz56c4b289"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_vp5p6pbasf13_eeeeec74 {
        @Allocation { source = "e_vp5p6pbasf13"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_vpcdk2ejs2yw_47f39bb3 {
        @Allocation { source = "e_vpcdk2ejs2yw"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_vpep7nkcn3sm_83c058c2 {
        @Allocation { source = "e_vpep7nkcn3sm"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_vr6h8yzgqvqs_0c2b1f8e {
        @Allocation { source = "e_vr6h8yzgqvqs"; target = "e_sen4ppar2xs3"; targetPath = "crates/sysml-core/src/edit/delete_impact.rs"; targetSymbol = "crates::sysml-core::edit::delete_impact"; }
    }
    allocation a_e_vsja0n2kvtga_8d8ba016 {
        @Allocation { source = "e_vsja0n2kvtga"; target = "e_cn7436kcbk99"; targetPath = "crates/sysml-core/src/edit/tagging.rs"; targetSymbol = "crates::sysml-core::edit::tagging"; }
    }
    allocation a_e_vtffexyhb4ak_f60f76b4 {
        @Allocation { source = "e_vtffexyhb4ak"; target = "e_6fztgjacay5x"; targetPath = "src/client/project-options.ts"; targetSymbol = "src/client/project-options"; }
    }
    allocation a_e_vtffexyhb4ak_1b7790db {
        @Allocation { source = "e_vtffexyhb4ak"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_vtyfbhaeq7x0_95a615c6 {
        @Allocation { source = "e_vtyfbhaeq7x0"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_vwkpgexjh9dg_8b3e79b1 {
        @Allocation { source = "e_vwkpgexjh9dg"; target = "e_qrd4y1fr167a"; targetPath = "crates/sysml-core/src/inlay.rs"; targetSymbol = "crates::sysml-core::inlay"; }
    }
    allocation a_e_vwy0cxwnr7w0_33944e61 {
        @Allocation { source = "e_vwy0cxwnr7w0"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_vyx8cwtfm09c_046621e0 {
        @Allocation { source = "e_vyx8cwtfm09c"; target = "e_mz0s11zk9nxm"; targetPath = "src/diagram/clipboard.ts"; targetSymbol = "src/diagram/clipboard"; }
    }
    allocation a_e_vyxw9s55kj9z_f5717984 {
        @Allocation { source = "e_vyxw9s55kj9z"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_w116vxz02gt9_b70f476c {
        @Allocation { source = "e_w116vxz02gt9"; target = "e_9sdr9j41w5hb"; targetPath = "src/diagram/related.ts"; targetSymbol = "src/diagram/related"; }
    }
    allocation a_e_w2dy5bkkrbe5_2d07127a {
        @Allocation { source = "e_w2dy5bkkrbe5"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_w3egaed1mgq3_42d7999a {
        @Allocation { source = "e_w3egaed1mgq3"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_w3yb09qhe8sz_620cd300 {
        @Allocation { source = "e_w3yb09qhe8sz"; target = "e_v07rtvq4apkz"; targetPath = "src/webview/diagram/routing-intents.ts"; targetSymbol = "src/webview/diagram/routing-intents"; }
    }
    allocation a_e_w6fhdkdkzp8c_f5717984 {
        @Allocation { source = "e_w6fhdkdkzp8c"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_w84pcx915whn_d068c893 {
        @Allocation { source = "e_w84pcx915whn"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_w85h83wdss6r_22ec104d {
        @Allocation { source = "e_w85h83wdss6r"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_wcmjw6qejpyx_ede49c6b {
        @Allocation { source = "e_wcmjw6qejpyx"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_wentfwh3p9s1_75176c7e {
        @Allocation { source = "e_wentfwh3p9s1"; target = "e_g6yaz386h30v"; targetPath = "crates/sysml-core/src/edit/export_package.rs"; targetSymbol = "crates::sysml-core::edit::export_package"; }
    }
    allocation a_e_wh9ttyzka55r_940309b0 {
        @Allocation { source = "e_wh9ttyzka55r"; target = "e_v15pwh1p1r6k"; targetPath = "src/dodaf/document.ts"; targetSymbol = "src/dodaf/document"; }
    }
    allocation a_e_wm2jredkjazx_4364e01c {
        @Allocation { source = "e_wm2jredkjazx"; target = "e_j9khy66x7r2c"; targetPath = "src/webview/diagram/inline-input.ts"; targetSymbol = "src/webview/diagram/inline-input"; }
    }
    allocation a_e_wna3ned7yxt5_74d64b38 {
        @Allocation { source = "e_wna3ned7yxt5"; target = "e_rahjc10rr02q"; targetPath = "src/client/plan-requests.ts"; targetSymbol = "src/client/plan-requests"; }
    }
    allocation a_e_wpptyjgfbs39_3abd84b2 {
        @Allocation { source = "e_wpptyjgfbs39"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_wq9dqp9yvc2z_b64338a8 {
        @Allocation { source = "e_wq9dqp9yvc2z"; target = "e_778m76xtszwv"; targetPath = "src/shared/model/keywords.ts"; targetSymbol = "src/shared/model/keywords"; }
    }
    allocation a_e_wq9dqp9yvc2z_456fb198 {
        @Allocation { source = "e_wq9dqp9yvc2z"; target = "e_eav669mvq527"; targetPath = "src/shared/model/names.ts"; targetSymbol = "src/shared/model/names"; }
    }
    allocation a_e_wq9dqp9yvc2z_d81c5fda {
        @Allocation { source = "e_wq9dqp9yvc2z"; target = "e_zv1a17eg6xwy"; targetPath = "src/shared/model/tokenizer.ts"; targetSymbol = "src/shared/model/tokenizer"; }
    }
    allocation a_e_wqkkx03a7ct3_e4f73650 {
        @Allocation { source = "e_wqkkx03a7ct3"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_wrsv5avhwm87_1fdbfcd8 {
        @Allocation { source = "e_wrsv5avhwm87"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_ws8ykwtxe8n5_f5717984 {
        @Allocation { source = "e_ws8ykwtxe8n5"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_wsecsan239pb_ba625221 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_wsecsan239pb_feda391b {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_wsecsan239pb_50571f54 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_wsecsan239pb_77b0ed7c {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_wsecsan239pb_9e21b89a {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_wsecsan239pb_5f9f519e {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_wsecsan239pb_67858fe5 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_wsecsan239pb_7e2509f1 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_wsecsan239pb_5bf660cb {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_wsecsan239pb_29bfab5a {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_wsecsan239pb_aa29d463 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_wsecsan239pb_497f03bb {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_wsecsan239pb_eb0bd847 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_wsecsan239pb_d6472b95 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_wsecsan239pb_9c35ca38 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_wsecsan239pb_1d9a701e {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_wsecsan239pb_55b2ad54 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_wsecsan239pb_dcc97c9a {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_wsecsan239pb_99d58584 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_wsecsan239pb_2962ba5a {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_wsecsan239pb_1fdbfcd8 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_wsecsan239pb_c3f91ab9 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_wsecsan239pb_c5fae75f {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_wsecsan239pb_4a847086 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_wsecsan239pb_6c1d3072 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_wsecsan239pb_88451103 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_wsecsan239pb_1a393eb3 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_wsecsan239pb_18d6be1a {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_wsecsan239pb_50dfdc2f {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_wsecsan239pb_c8ba2c8c {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_wsecsan239pb_440a2d34 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_wsecsan239pb_725640bd {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_wsecsan239pb_9efa69f5 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_wsecsan239pb_1f7de515 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_wsecsan239pb_78e98478 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_wsecsan239pb_3b331676 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_wsecsan239pb_431940b4 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_wsecsan239pb_1a9acde8 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_wsecsan239pb_d867d25e {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_wsecsan239pb_e03e264a {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_wsecsan239pb_94cdddc9 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_wsecsan239pb_b03274fa {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_wsecsan239pb_5ad94e61 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_wsecsan239pb_3d9f753b {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_wsecsan239pb_8153f92c {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_wsecsan239pb_12ac286d {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_wsecsan239pb_2bf5f6f0 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_wsecsan239pb_5eda9a4d {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_wsecsan239pb_c7063f60 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_wsecsan239pb_193bc895 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_wsecsan239pb_0c5aa883 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_wsecsan239pb_14b7de24 {
        @Allocation { source = "e_wsecsan239pb"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_wsecsan239pb_927ec3ec {
        @Allocation { source = "e_wsecsan239pb"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_wsecsan239pb_7f7dd286 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_wsecsan239pb_c5e687bb {
        @Allocation { source = "e_wsecsan239pb"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_wsecsan239pb_6a71686a {
        @Allocation { source = "e_wsecsan239pb"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_wsecsan239pb_33944e61 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_wsecsan239pb_d0938b61 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_wsecsan239pb_bd2217df {
        @Allocation { source = "e_wsecsan239pb"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_wsecsan239pb_e9dd15f7 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_wsecsan239pb_086e5475 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_wsecsan239pb_22ec104d {
        @Allocation { source = "e_wsecsan239pb"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_wsecsan239pb_0c9b2a42 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_wsecsan239pb_f1e6a419 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_wsecsan239pb_afa47e79 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_wsecsan239pb_a74eae18 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_wsecsan239pb_2d07127a {
        @Allocation { source = "e_wsecsan239pb"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_wsecsan239pb_83c058c2 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_wsecsan239pb_b6cfc0b1 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_wsecsan239pb_8d2004e3 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_wsecsan239pb_57019d4c {
        @Allocation { source = "e_wsecsan239pb"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_wsecsan239pb_2200f141 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_wsecsan239pb_c1dcaef9 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_wsecsan239pb_36f688bd {
        @Allocation { source = "e_wsecsan239pb"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_wtkp70j1n406_afa47e79 {
        @Allocation { source = "e_wtkp70j1n406"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_wv97vn9mcj5t_ddc92be2 {
        @Allocation { source = "e_wv97vn9mcj5t"; target = "e_ntccj6zppjp4"; targetPath = "src/diagram/describe.ts"; targetSymbol = "src/diagram/describe"; }
    }
    allocation a_e_ww39fgcdzqnh_021a8ca4 {
        @Allocation { source = "e_ww39fgcdzqnh"; target = "e_pf7kqhjsnx3f"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes"; }
    }
    allocation a_e_wz6vsvevtdm0_27255b72 {
        @Allocation { source = "e_wz6vsvevtdm0"; target = "e_cd19vcsb4q59"; targetPath = "crates/sysml-core/src/tools/mod.rs"; targetSymbol = "crates::sysml-core::tools"; }
    }
    allocation a_e_x04rjg7nzzxc_fb73d348 {
        @Allocation { source = "e_x04rjg7nzzxc"; target = "e_8jad7z2bdd1x"; targetPath = "src/requirements/layout.ts"; targetSymbol = "src/requirements/layout"; }
    }
    allocation a_e_x25kzr679vrv_1a393eb3 {
        @Allocation { source = "e_x25kzr679vrv"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_x343q64gmhgg_aa2cce7f {
        @Allocation { source = "e_x343q64gmhgg"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_x3t74n10vbbn_30c228a4 {
        @Allocation { source = "e_x3t74n10vbbn"; targetGlob = "src/webview/requirements/{main,doc-menu}.ts"; }
    }
    allocation a_e_x62j4t9a6zng_a5c732b0 {
        @Allocation { source = "e_x62j4t9a6zng"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_x6ecsmr3psxa_d615ef63 {
        @Allocation { source = "e_x6ecsmr3psxa"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_x6ecsmr3psxa_d2003e42 {
        @Allocation { source = "e_x6ecsmr3psxa"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_xarf8efddmwp_086e5475 {
        @Allocation { source = "e_xarf8efddmwp"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_xbxexcfq7zbw_60dff636 {
        @Allocation { source = "e_xbxexcfq7zbw"; target = "e_3n45jnpz5pt9"; targetPath = "crates/sysml-core/src/tools/behavior_tools.rs"; targetSymbol = "crates::sysml-core::tools::behavior_tools"; }
    }
    allocation a_e_xcnhy0pya63y_7b3dd0ce {
        @Allocation { source = "e_xcnhy0pya63y"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_xcnr44jbgrjn_c64f07cf {
        @Allocation { source = "e_xcnr44jbgrjn"; target = "e_mpee28gz3gjt"; targetPath = "crates/sysml-cli/src/help.rs"; targetSymbol = "crates::sysml-cli::help"; }
    }
    allocation a_e_xdzvn0d7z3kn_9c27ac4d {
        @Allocation { source = "e_xdzvn0d7z3kn"; targetGlob = "crates/sysml-physical/src/extract/**"; }
    }
    allocation a_e_xdzvn0d7z3kn_50a52025 {
        @Allocation { source = "e_xdzvn0d7z3kn"; target = "e_m5yd5rkqb3w7"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_xetdh2htn938_01b31245 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_xetdh2htn938_650375c2 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_xetdh2htn938_9b62c291 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_xetdh2htn938_54365d82 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_xetdh2htn938_5babf68c {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_xetdh2htn938_a1bc1594 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_xetdh2htn938_ba625221 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_xetdh2htn938_feda391b {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_xetdh2htn938_50571f54 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_xetdh2htn938_77b0ed7c {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_xetdh2htn938_9e21b89a {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_xetdh2htn938_5f9f519e {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_xetdh2htn938_67858fe5 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_xetdh2htn938_7e2509f1 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_xetdh2htn938_5bf660cb {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_xetdh2htn938_29bfab5a {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_xetdh2htn938_aa29d463 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_xetdh2htn938_497f03bb {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_xetdh2htn938_eb0bd847 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_xetdh2htn938_d6472b95 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_xetdh2htn938_9c35ca38 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_xetdh2htn938_1d9a701e {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_xetdh2htn938_55b2ad54 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_xetdh2htn938_dcc97c9a {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_xetdh2htn938_99d58584 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_xetdh2htn938_2962ba5a {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_xetdh2htn938_1fdbfcd8 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_xetdh2htn938_c3f91ab9 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_xetdh2htn938_c5fae75f {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_xetdh2htn938_7c4f4940 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "scripts/{check-vsix,gallery-viewer,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_xetdh2htn938_1c5ea0a9 {
        @Allocation { source = "e_xetdh2htn938"; targetGlob = "scripts/{install,test-install}.sh"; }
    }
    allocation a_e_xetdh2htn938_f8ff985c {
        @Allocation { source = "e_xetdh2htn938"; target = "e_11jzhpqfbph4"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_xetdh2htn938_7f7dd286 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_xetdh2htn938_c5e687bb {
        @Allocation { source = "e_xetdh2htn938"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_xetdh2htn938_33944e61 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_xetdh2htn938_e9dd15f7 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_xetdh2htn938_d433052b {
        @Allocation { source = "e_xetdh2htn938"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_xetdh2htn938_086e5475 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_xetdh2htn938_54710faf {
        @Allocation { source = "e_xetdh2htn938"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_xetdh2htn938_22ec104d {
        @Allocation { source = "e_xetdh2htn938"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_xetdh2htn938_23108e47 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_xetdh2htn938_0c9b2a42 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_xetdh2htn938_d068c893 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_xetdh2htn938_a74eae18 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_xetdh2htn938_b6cfc0b1 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_xetdh2htn938_ef4bacef {
        @Allocation { source = "e_xetdh2htn938"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_xetdh2htn938_8d2004e3 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_xetdh2htn938_57019d4c {
        @Allocation { source = "e_xetdh2htn938"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_xetdh2htn938_c1dcaef9 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_xetdh2htn938_36f688bd {
        @Allocation { source = "e_xetdh2htn938"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_xetdh2htn938_0340494b {
        @Allocation { source = "e_xetdh2htn938"; target = "e_ysc2nfmhfaas"; targetPath = "scripts/dev.sh"; targetSymbol = "scripts/dev.sh"; }
    }
    allocation a_e_xevxs01kvf0w_a204e898 {
        @Allocation { source = "e_xevxs01kvf0w"; target = "e_hav1gmrm7z96"; targetPath = "src/webview/diagram/route-edit.ts"; targetSymbol = "src/webview/diagram/route-edit"; }
    }
    allocation a_e_xgjh80k0pbh8_2d80c5a6 {
        @Allocation { source = "e_xgjh80k0pbh8"; target = "e_4r5zs1r4v7f9"; targetPath = "crates/sysml-core/src/edit/specialize.rs"; targetSymbol = "crates::sysml-core::edit::specialize"; }
    }
    allocation a_e_xgnfz5fnp0d8_36cc9660 {
        @Allocation { source = "e_xgnfz5fnp0d8"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_xgnfz5fnp0d8_e4f73650 {
        @Allocation { source = "e_xgnfz5fnp0d8"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_xh5mwafq7vw1_c3f5bede {
        @Allocation { source = "e_xh5mwafq7vw1"; target = "e_wpr0spd5esd4"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model"; }
    }
    allocation a_e_xm929qgptkt9_086946d0 {
        @Allocation { source = "e_xm929qgptkt9"; target = "e_pm06v7skm882"; targetPath = "src/webview/viewer/select.ts"; targetSymbol = "src/webview/viewer/select"; }
    }
    allocation a_e_xmvedxe12tze_5bf660cb {
        @Allocation { source = "e_xmvedxe12tze"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_xpkdgb9bz0h6_95f2e2b0 {
        @Allocation { source = "e_xpkdgb9bz0h6"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_xq4rw628d5yk_bf2e1169 {
        @Allocation { source = "e_xq4rw628d5yk"; targetGlob = "src/webview/diagram/{align,arrange}.ts"; }
    }
    allocation a_e_xsbp28r70a96_6d567a7d {
        @Allocation { source = "e_xsbp28r70a96"; target = "e_j26xp8w1v33j"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list"; }
    }
    allocation a_e_xty3rpjtdr03_17ca6178 {
        @Allocation { source = "e_xty3rpjtdr03"; target = "e_5keqjgy2gvra"; targetPath = "src/requirements/view-model.ts"; targetSymbol = "src/requirements/view-model"; }
    }
    allocation a_e_xw8nq2dvhyyq_6b0186fc {
        @Allocation { source = "e_xw8nq2dvhyyq"; target = "e_6f9wgt2173bb"; targetPath = "src/requirements/configurations.ts"; targetSymbol = "src/requirements/configurations"; }
    }
    allocation a_e_xx5q53vwc225_9efc1766 {
        @Allocation { source = "e_xx5q53vwc225"; target = "e_062zwg4cc4c7"; targetPath = "crates/sysml-core/src/edit/requirement_parts.rs"; targetSymbol = "crates::sysml-core::edit::requirement_parts"; }
    }
    allocation a_e_xxh6sp0bhzef_f5717984 {
        @Allocation { source = "e_xxh6sp0bhzef"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_xy7m0tvjmqpm_497f03bb {
        @Allocation { source = "e_xy7m0tvjmqpm"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_xz3hx3wq8j0g_a44684a8 {
        @Allocation { source = "e_xz3hx3wq8j0g"; target = "e_dvzpzns0cr7p"; targetPath = "src/shared/model/variability.ts"; targetSymbol = "src/shared/model/variability"; }
    }
    allocation a_e_y0pd8ksqcv3v_e9010d8a {
        @Allocation { source = "e_y0pd8ksqcv3v"; target = "e_79253yb6tstx"; targetPath = "src/webview/diagram/legend.ts"; targetSymbol = "src/webview/diagram/legend"; }
    }
    allocation a_e_y1xj71nj0ss0_c74a7a10 {
        @Allocation { source = "e_y1xj71nj0ss0"; target = "e_qjzvh9cjnw5h"; targetPath = "src/webview/diagram/key-modes.ts"; targetSymbol = "src/webview/diagram/key-modes"; }
    }
    allocation a_e_y1ypyh9yzvzf_43b030e2 {
        @Allocation { source = "e_y1ypyh9yzvzf"; target = "e_anndbgt2sx4j"; targetPath = "crates/sysml-core/src/diagram/mod.rs"; targetSymbol = "crates::sysml-core::diagram"; }
    }
    allocation a_e_y3pkan009pxv_e4805c0f {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_y3pkan009pxv_6c1d3072 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_y3pkan009pxv_88451103 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_y3pkan009pxv_1a393eb3 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_y3pkan009pxv_18d6be1a {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_y3pkan009pxv_50dfdc2f {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_y3pkan009pxv_c8ba2c8c {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_y3pkan009pxv_440a2d34 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_y3pkan009pxv_725640bd {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_y3pkan009pxv_9efa69f5 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_y3pkan009pxv_1f7de515 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_y3pkan009pxv_78e98478 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_y3pkan009pxv_3b331676 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_y3pkan009pxv_431940b4 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_y3pkan009pxv_1a9acde8 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_y3pkan009pxv_d867d25e {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_y3pkan009pxv_e03e264a {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_y3pkan009pxv_71ad71c9 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_y3pkan009pxv_f1bedda1 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_y3pkan009pxv_94cdddc9 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_y3pkan009pxv_b03274fa {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_y3pkan009pxv_5ad94e61 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_y3pkan009pxv_3d9f753b {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_y3pkan009pxv_8153f92c {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_y3pkan009pxv_12ac286d {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_y3pkan009pxv_2bf5f6f0 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_y3pkan009pxv_42d7999a {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/skills/**"; }
    }
    allocation a_e_y3pkan009pxv_5eda9a4d {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_y3pkan009pxv_c7063f60 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_y3pkan009pxv_193bc895 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_y3pkan009pxv_0c5aa883 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_y3pkan009pxv_14b7de24 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_y3pkan009pxv_9a764048 {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/{agent-integration,agent-channels}.ts"; }
    }
    allocation a_e_y3pkan009pxv_ddeff76a {
        @Allocation { source = "e_y3pkan009pxv"; targetGlob = "src/{agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_y3pkan009pxv_927ec3ec {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_y3pkan009pxv_95f2e2b0 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_y3pkan009pxv_6a71686a {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_y3pkan009pxv_ea056448 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_y3pkan009pxv_bdbc4b00 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_hhckshd0c81j"; targetPath = "src/agent-paths.ts"; targetSymbol = "src/agent-paths"; }
    }
    allocation a_e_y3pkan009pxv_2d07127a {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_y3pkan009pxv_aa2cce7f {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_y47ngbdhx1tz_497f03bb {
        @Allocation { source = "e_y47ngbdhx1tz"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_y4b1xsnhvtdc_e2ce73b0 {
        @Allocation { source = "e_y4b1xsnhvtdc"; target = "e_w1bk5an5xy8s"; targetPath = "src/webview/viewer/levels.ts"; targetSymbol = "src/webview/viewer/levels"; }
    }
    allocation a_e_y5h47rnbzfw8_100c105d {
        @Allocation { source = "e_y5h47rnbzfw8"; target = "e_sz315zy0d91b"; targetPath = "crates/sysml-physical/src/allocate.rs"; targetSymbol = "crates::sysml-physical::allocate"; }
    }
    allocation a_e_y5yp7dw6zvek_6da498b8 {
        @Allocation { source = "e_y5yp7dw6zvek"; target = "e_zt38ptfmnjzd"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior"; }
    }
    allocation a_e_y7nr31d4ses7_4b2e1dc0 {
        @Allocation { source = "e_y7nr31d4ses7"; target = "e_9rjmvsdbjn8w"; targetPath = "src/webview/shared/highlight.ts"; targetSymbol = "src/webview/shared/highlight"; }
    }
    allocation a_e_y8fn36m6sqhd_18d6be1a {
        @Allocation { source = "e_y8fn36m6sqhd"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_y8fn36m6sqhd_6a71686a {
        @Allocation { source = "e_y8fn36m6sqhd"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_y92p5ee290gq_7aa43682 {
        @Allocation { source = "e_y92p5ee290gq"; target = "e_npbgpwrn8v8d"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_y94e71btv5mt_086e5475 {
        @Allocation { source = "e_y94e71btv5mt"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_y95dz23590tx_1fe9bb8f {
        @Allocation { source = "e_y95dz23590tx"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_yazj59gmrg2r_66dc5854 {
        @Allocation { source = "e_yazj59gmrg2r"; target = "e_2j8w7yfnrxcj"; targetPath = "src/webview/diagram/shortcuts.ts"; targetSymbol = "src/webview/diagram/shortcuts"; }
    }
    allocation a_e_yb1t527xbe5r_2200f141 {
        @Allocation { source = "e_yb1t527xbe5r"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_ybw44vvyx4jg_ddf0ea38 {
        @Allocation { source = "e_ybw44vvyx4jg"; target = "e_x8vx8mm2x5fk"; targetPath = "crates/sysml-core/src/edit/find_replace.rs"; targetSymbol = "crates::sysml-core::edit::find_replace"; }
    }
    allocation a_e_yf9ewxpz2b32_2aea4a36 {
        @Allocation { source = "e_yf9ewxpz2b32"; target = "e_m2cf0j228hh1"; targetPath = "src/client/sync-open-documents.ts"; targetSymbol = "src/client/sync-open-documents"; }
    }
    allocation a_e_yfsnk98t0q02_ba2c1039 {
        @Allocation { source = "e_yfsnk98t0q02"; target = "e_8vehqj8k075e"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock"; }
    }
    allocation a_e_ygzr98yydgk3_0cad20bf {
        @Allocation { source = "e_ygzr98yydgk3"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_yjnz5v18fasm_1a69b454 {
        @Allocation { source = "e_yjnz5v18fasm"; target = "e_e36jr5dq3ynk"; targetPath = "src/diagram/inside.ts"; targetSymbol = "src/diagram/inside"; }
    }
    allocation a_e_ykasmq3smre1_c2239060 {
        @Allocation { source = "e_ykasmq3smre1"; target = "e_wbwqsqe6ay1p"; targetPath = "src/shared/edit/text.ts"; targetSymbol = "src/shared/edit/text"; }
    }
    allocation a_e_ykt6pcz91d1p_3f06299c {
        @Allocation { source = "e_ykt6pcz91d1p"; target = "e_zjettcdh94jc"; targetPath = "src/webview/diagram/group-placement.ts"; targetSymbol = "src/webview/diagram/group-placement"; }
    }
    allocation a_e_yn5vtzbjpn7s_ec90a8ea {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "scripts/{gallery-add,gallery-build,gallery-lib,viewer-data}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_15225ad6 {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_14c85b74 {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_6c585e56 {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_d1912758 {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_91e6cf93 {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_1fe9bb8f {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_f870a033 {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_yn5vtzbjpn7s_b5f48eb7 {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/viewer/{data,load,levels,router}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_fe4f1a35 {
        @Allocation { source = "e_yn5vtzbjpn7s"; targetGlob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
    }
    allocation a_e_yn5vtzbjpn7s_c179b56a {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_yn5vtzbjpn7s_f431b52c {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_yqqf1nk449n5_ca8e8d08 {
        @Allocation { source = "e_yqqf1nk449n5"; target = "e_8xpnhgfww0x4"; targetPath = "src/webview/diagram/crossings.ts"; targetSymbol = "src/webview/diagram/crossings"; }
    }
    allocation a_e_yqs4ckjkn75y_67c2efa8 {
        @Allocation { source = "e_yqs4ckjkn75y"; target = "e_kda5z4qc2yty"; targetPath = "src/dodaf/mapping.ts"; targetSymbol = "src/dodaf/mapping"; }
    }
    allocation a_e_yqy2sv6x0yqz_95a615c6 {
        @Allocation { source = "e_yqy2sv6x0yqz"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_ysbgj8c75t1h_83c058c2 {
        @Allocation { source = "e_ysbgj8c75t1h"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_yscd309z54b0_c7063f60 {
        @Allocation { source = "e_yscd309z54b0"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_yscd309z54b0_0c5aa883 {
        @Allocation { source = "e_yscd309z54b0"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_yscd309z54b0_14b7de24 {
        @Allocation { source = "e_yscd309z54b0"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_ysrssgd9w51m_c10c6d61 {
        @Allocation { source = "e_ysrssgd9w51m"; targetGlob = "src/markdown/{plugin,preview}.ts"; }
    }
    allocation a_e_yywd8tgwy5hm_40d64c64 {
        @Allocation { source = "e_yywd8tgwy5hm"; target = "e_b3c9z5gyhzg6"; targetPath = "src/diagram/reconcile.ts"; targetSymbol = "src/diagram/reconcile"; }
    }
    allocation a_e_yz93rjvsv9qw_3abd84b2 {
        @Allocation { source = "e_yz93rjvsv9qw"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_z02vmjhtd92y_7c234a96 {
        @Allocation { source = "e_z02vmjhtd92y"; target = "e_ecyrwz7k63w7"; targetPath = "src/diagram/gesture-drop.ts"; targetSymbol = "src/diagram/gesture-drop"; }
    }
    allocation a_e_z0q1p5aqheqb_611fb00c {
        @Allocation { source = "e_z0q1p5aqheqb"; target = "e_vwzqsjarba9b"; targetPath = "crates/sysml-core/src/edit/refs.rs"; targetSymbol = "crates::sysml-core::edit::refs"; }
    }
    allocation a_e_z13pp3hwh4fp_c3f91ab9 {
        @Allocation { source = "e_z13pp3hwh4fp"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_z1c4j74p87yr_1c5ea0a9 {
        @Allocation { source = "e_z1c4j74p87yr"; targetGlob = "scripts/{install,test-install}.sh"; }
    }
    allocation a_e_z22j01kyer5c_83c058c2 {
        @Allocation { source = "e_z22j01kyer5c"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_z2yh0d1ktr64_9095ec8c {
        @Allocation { source = "e_z2yh0d1ktr64"; target = "e_tabzwqeyne83"; targetPath = "src/shared/model/inherited.ts"; targetSymbol = "src/shared/model/inherited"; }
    }
    allocation a_e_z30mz97ex8aw_d0938b61 {
        @Allocation { source = "e_z30mz97ex8aw"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_z3zaqvx400jg_507a2a8a {
        @Allocation { source = "e_z3zaqvx400jg"; target = "e_4208jk0xvnxw"; targetPath = "src/diagram/intent-check.ts"; targetSymbol = "src/diagram/intent-check"; }
    }
    allocation a_e_z5nmn0zekwe2_f9045db8 {
        @Allocation { source = "e_z5nmn0zekwe2"; target = "e_w53a24hgb21p"; targetPath = "src/webview/diagram/connect.ts"; targetSymbol = "src/webview/diagram/connect"; }
    }
    allocation a_e_z63a741717ab_83c058c2 {
        @Allocation { source = "e_z63a741717ab"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_z9rc6cxzmbbj_83c058c2 {
        @Allocation { source = "e_z9rc6cxzmbbj"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_za3y3qxnc94z_a44ba368 {
        @Allocation { source = "e_za3y3qxnc94z"; target = "e_3vbdys421kjm"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_zat5gpsfe8aj_eda3a761 {
        @Allocation { source = "e_zat5gpsfe8aj"; target = "e_6ajt80vc98gp"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist"; }
    }
    allocation a_e_zatxjr5wek0b_d16177b9 {
        @Allocation { source = "e_zatxjr5wek0b"; target = "e_ay9ktzsc24bj"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest"; }
    }
    allocation a_e_zbd2jebcp3vk_d59987bb {
        @Allocation { source = "e_zbd2jebcp3vk"; targetGlob = "crates/sysml-cli/src/{envelope,commands}.rs"; }
    }
    allocation a_e_zbjftt5q1fsf_5888fc34 {
        @Allocation { source = "e_zbjftt5q1fsf"; target = "e_bn1tk1trq7ns"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create"; }
    }
    allocation a_e_zbsn5g8va908_ba625221 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_zbsn5g8va908_feda391b {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_zbsn5g8va908_50571f54 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_zbsn5g8va908_77b0ed7c {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_zbsn5g8va908_9e21b89a {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member}.rs"; }
    }
    allocation a_e_zbsn5g8va908_5f9f519e {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_zbsn5g8va908_67858fe5 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_zbsn5g8va908_7e2509f1 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_zbsn5g8va908_5bf660cb {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_zbsn5g8va908_29bfab5a {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_zbsn5g8va908_aa29d463 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_zbsn5g8va908_497f03bb {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_zbsn5g8va908_eb0bd847 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_zbsn5g8va908_d6472b95 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_zbsn5g8va908_9c35ca38 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_zbsn5g8va908_1d9a701e {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_zbsn5g8va908_55b2ad54 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_zbsn5g8va908_dcc97c9a {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_zbsn5g8va908_99d58584 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_zbsn5g8va908_2962ba5a {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_zbsn5g8va908_1fdbfcd8 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_zbsn5g8va908_c3f91ab9 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_zbsn5g8va908_c5fae75f {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_zbsn5g8va908_4a847086 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_zbsn5g8va908_6c1d3072 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_zbsn5g8va908_88451103 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_zbsn5g8va908_1a393eb3 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_zbsn5g8va908_18d6be1a {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_zbsn5g8va908_50dfdc2f {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_zbsn5g8va908_c8ba2c8c {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_zbsn5g8va908_440a2d34 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/{commands,new-diagram,build-command}.ts"; }
    }
    allocation a_e_zbsn5g8va908_725640bd {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/{diagram-editor,open-phases,crossing-store,naming,intent-check}.ts"; }
    }
    allocation a_e_zbsn5g8va908_9efa69f5 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/{group-commands,style-commands,visibility-commands,clipboard}.ts"; }
    }
    allocation a_e_zbsn5g8va908_1f7de515 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/{nav-history,origins,diagram-index,selection-follow}.ts"; }
    }
    allocation a_e_zbsn5g8va908_78e98478 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_zbsn5g8va908_3b331676 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_zbsn5g8va908_431940b4 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/diagram/{write-file,write-uri,read-settled}.ts"; }
    }
    allocation a_e_zbsn5g8va908_1a9acde8 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_zbsn5g8va908_d867d25e {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_zbsn5g8va908_e03e264a {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_zbsn5g8va908_94cdddc9 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_zbsn5g8va908_b03274fa {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_zbsn5g8va908_5ad94e61 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_zbsn5g8va908_3d9f753b {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations}.ts"; }
    }
    allocation a_e_zbsn5g8va908_8153f92c {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_zbsn5g8va908_12ac286d {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_zbsn5g8va908_2bf5f6f0 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_zbsn5g8va908_5eda9a4d {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_zbsn5g8va908_c7063f60 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_zbsn5g8va908_193bc895 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_zbsn5g8va908_15225ad6 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene}.ts"; }
    }
    allocation a_e_zbsn5g8va908_14c85b74 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_zbsn5g8va908_6c585e56 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_zbsn5g8va908_d1912758 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure,view-input}.ts"; }
    }
    allocation a_e_zbsn5g8va908_91e6cf93 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_zbsn5g8va908_1fe9bb8f {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations}.ts"; }
    }
    allocation a_e_zbsn5g8va908_0c5aa883 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_zbsn5g8va908_14b7de24 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_zbsn5g8va908_f870a033 {
        @Allocation { source = "e_zbsn5g8va908"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_zbsn5g8va908_c179b56a {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_zbsn5g8va908_927ec3ec {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_zbsn5g8va908_7f7dd286 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_zbsn5g8va908_c5e687bb {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_zbsn5g8va908_6a71686a {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_zbsn5g8va908_33944e61 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_zbsn5g8va908_d0938b61 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_zbsn5g8va908_bd2217df {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_zbsn5g8va908_e9dd15f7 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_zbsn5g8va908_086e5475 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_zbsn5g8va908_22ec104d {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_zbsn5g8va908_0c9b2a42 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_zbsn5g8va908_f1e6a419 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_zbsn5g8va908_afa47e79 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_zbsn5g8va908_a74eae18 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_zbsn5g8va908_2d07127a {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_zbsn5g8va908_83c058c2 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_zbsn5g8va908_b6cfc0b1 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_zbsn5g8va908_8d2004e3 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_zbsn5g8va908_f431b52c {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_zbsn5g8va908_57019d4c {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_zbsn5g8va908_2200f141 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_zbsn5g8va908_c1dcaef9 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_zbsn5g8va908_36f688bd {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_zfe0w813tq37_54d741fc {
        @Allocation { source = "e_zfe0w813tq37"; target = "e_7nasm6qg8wp4"; targetPath = "src/diagram/selection-follow.ts"; targetSymbol = "src/diagram/selection-follow"; }
    }
    allocation a_e_zfym8f10yx4v_7f7dd286 {
        @Allocation { source = "e_zfym8f10yx4v"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_zg3cd5rqbnav_7aa43682 {
        @Allocation { source = "e_zg3cd5rqbnav"; target = "e_npbgpwrn8v8d"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_zjf2gz2cx4de_e9dd15f7 {
        @Allocation { source = "e_zjf2gz2cx4de"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_zp3p1exr3dp7_927ec3ec {
        @Allocation { source = "e_zp3p1exr3dp7"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_zqd1wzb7db1s_6a856469 {
        @Allocation { source = "e_zqd1wzb7db1s"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_zqsbsgft3e4s_927ec3ec {
        @Allocation { source = "e_zqsbsgft3e4s"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_zspdtqyvnets_95a615c6 {
        @Allocation { source = "e_zspdtqyvnets"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_zth3mpsccfwe_d068c893 {
        @Allocation { source = "e_zth3mpsccfwe"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_zve1j16rayva_ac5771e5 {
        @Allocation { source = "e_zve1j16rayva"; target = "e_0qvbk6res4f2"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids"; }
    }
    allocation a_e_zyk07vbxnb5z_8153f92c {
        @Allocation { source = "e_zyk07vbxnb5z"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_zyxwte9wcgg6_95a615c6 {
        @Allocation { source = "e_zyxwte9wcgg6"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
}
