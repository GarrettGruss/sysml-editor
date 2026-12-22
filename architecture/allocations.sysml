// Allocations of logical elements to physical ones (hand-maintained, D176).
// source is an e_ ID from .sysml/ids.json, and so is target: a rename or move keeps them valid.
// targetGlob replaces target: a glob over @CodeRef paths (`;` separates patterns, a leading
// `!` excludes, {a,b} lists alternatives); it covers every module and entry point it matches.
// targetPath and targetSymbol only name the target in messages if it is removed.
package Allocations {
    private import Physical::*;
    allocation a_e_025e8ktrdpbk_e4805c0f {
        @Allocation { source = "e_025e8ktrdpbk"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_03gv8napc03p_1c5ea0a9 {
        @Allocation { source = "e_03gv8napc03p"; targetGlob = "scripts/{install,test-install}.sh"; }
    }
    allocation a_e_043f3a1nyv7y_55b2ad54 {
        @Allocation { source = "e_043f3a1nyv7y"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_04f5e4fk670n_94cdddc9 {
        @Allocation { source = "e_04f5e4fk670n"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_0910tgz5hwjt_d0a338b9 {
        @Allocation { source = "e_0910tgz5hwjt"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_09rt3q2scngf_8c584f24 {
        @Allocation { source = "e_09rt3q2scngf"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure}.ts"; }
    }
    allocation a_e_0bkx809t1y0y_9c35ca38 {
        @Allocation { source = "e_0bkx809t1y0y"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_0k02rdjsvjxr_33944e61 {
        @Allocation { source = "e_0k02rdjsvjxr"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_0ksh7e9yrtbg_5eda9a4d {
        @Allocation { source = "e_0ksh7e9yrtbg"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_0ma6q39mfqck_a1bc1594 {
        @Allocation { source = "e_0ma6q39mfqck"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_0s4y2hxvhcbs_78e98478 {
        @Allocation { source = "e_0s4y2hxvhcbs"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_0y64ndtgwh64_67858fe5 {
        @Allocation { source = "e_0y64ndtgwh64"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_10r6qs0vrvcj_4a847086 {
        @Allocation { source = "e_10r6qs0vrvcj"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_1896hfqzc83m_e4805c0f {
        @Allocation { source = "e_1896hfqzc83m"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_19dac8y1g1vb_0ba582a4 {
        @Allocation { source = "e_19dac8y1g1vb"; targetGlob = "src/requirements/{commands,controller,editor,configurations,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_1a7zfm1tpevk_1f404b22 {
        @Allocation { source = "e_1a7zfm1tpevk"; targetGlob = "crates/sysml-physical/src/{config,library,lib}.rs"; }
    }
    allocation a_e_1b8t5t93tmhm_23108e47 {
        @Allocation { source = "e_1b8t5t93tmhm"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_1ey38e3f7yj8_14c85b74 {
        @Allocation { source = "e_1ey38e3f7yj8"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_1fb5jp7566gf_50dfdc2f {
        @Allocation { source = "e_1fb5jp7566gf"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_1fb5jp7566gf_c8ba2c8c {
        @Allocation { source = "e_1fb5jp7566gf"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_1hfdbec3c2qb_0ba582a4 {
        @Allocation { source = "e_1hfdbec3c2qb"; targetGlob = "src/requirements/{commands,controller,editor,configurations,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_1t4vhv67nd8z_d0a338b9 {
        @Allocation { source = "e_1t4vhv67nd8z"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_20c1zrwzeb76_c179b56a {
        @Allocation { source = "e_20c1zrwzeb76"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_20scehap00dj_d504208a {
        @Allocation { source = "e_20scehap00dj"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene,view-input}.ts"; }
    }
    allocation a_e_2106b5jam6cr_83c058c2 {
        @Allocation { source = "e_2106b5jam6cr"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_22n5nem5qfqh_650375c2 {
        @Allocation { source = "e_22n5nem5qfqh"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_250vyze0x653_88451103 {
        @Allocation { source = "e_250vyze0x653"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_261vr66zgnr4_eb0bd847 {
        @Allocation { source = "e_261vr66zgnr4"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_261vr66zgnr4_a74eae18 {
        @Allocation { source = "e_261vr66zgnr4"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_261vr66zgnr4_57019d4c {
        @Allocation { source = "e_261vr66zgnr4"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_2avt1hnxt7md_3b331676 {
        @Allocation { source = "e_2avt1hnxt7md"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_2bxdnvxcdqpx_77b0ed7c {
        @Allocation { source = "e_2bxdnvxcdqpx"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_2gcw0j5tmgjn_c5e687bb {
        @Allocation { source = "e_2gcw0j5tmgjn"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_2hgk2jv5tewf_88451103 {
        @Allocation { source = "e_2hgk2jv5tewf"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_2hrbdkz0meqg_2d07127a {
        @Allocation { source = "e_2hrbdkz0meqg"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_2krkx7vaq7cp_086e5475 {
        @Allocation { source = "e_2krkx7vaq7cp"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_2p3s75zz6h63_99d58584 {
        @Allocation { source = "e_2p3s75zz6h63"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_2q1bshqea4rg_c7063f60 {
        @Allocation { source = "e_2q1bshqea4rg"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_2q1bshqea4rg_0c5aa883 {
        @Allocation { source = "e_2q1bshqea4rg"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_2q1bshqea4rg_14b7de24 {
        @Allocation { source = "e_2q1bshqea4rg"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_2rcknnbn0913_54365d82 {
        @Allocation { source = "e_2rcknnbn0913"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_2srmn4qwh5gv_193bc895 {
        @Allocation { source = "e_2srmn4qwh5gv"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_2teegp4wwmty_feda391b {
        @Allocation { source = "e_2teegp4wwmty"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_2vaae20e4mat_d0a338b9 {
        @Allocation { source = "e_2vaae20e4mat"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_2zs6jgzmpttc_8c584f24 {
        @Allocation { source = "e_2zs6jgzmpttc"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure}.ts"; }
    }
    allocation a_e_3242wra7sm6e_f870a033 {
        @Allocation { source = "e_3242wra7sm6e"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_3242wra7sm6e_f431b52c {
        @Allocation { source = "e_3242wra7sm6e"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_32ef3ws3kdc4_55b2ad54 {
        @Allocation { source = "e_32ef3ws3kdc4"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_38sszp2s3bey_d0a338b9 {
        @Allocation { source = "e_38sszp2s3bey"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_3fqdnh1w21j3_d6472b95 {
        @Allocation { source = "e_3fqdnh1w21j3"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_3k0wfpfgfpaw_cd92abb7 {
        @Allocation { source = "e_3k0wfpfgfpaw"; targetGlob = "scripts/{gallery-add,gallery-build,gallery-lib,gallery-viewer,viewer-data}.ts"; }
    }
    allocation a_e_3skphezfxq6g_a1bc1594 {
        @Allocation { source = "e_3skphezfxq6g"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_3te98361sq1j_8d2004e3 {
        @Allocation { source = "e_3te98361sq1j"; target = "e_r3qevgv9yyx3"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate"; }
    }
    allocation a_e_3tkzs9k4kmg7_01b31245 {
        @Allocation { source = "e_3tkzs9k4kmg7"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_3yy5e7c5dwme_aa29d463 {
        @Allocation { source = "e_3yy5e7c5dwme"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_4305cy1y6xsn_7e2509f1 {
        @Allocation { source = "e_4305cy1y6xsn"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_4b471hasdnfe_2962ba5a {
        @Allocation { source = "e_4b471hasdnfe"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_4cbwg5f0xqfb_5babf68c {
        @Allocation { source = "e_4cbwg5f0xqfb"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_4cf5bajer2rg_6c585e56 {
        @Allocation { source = "e_4cf5bajer2rg"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_4d68m9yfq3n7_9c35ca38 {
        @Allocation { source = "e_4d68m9yfq3n7"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_4gcakbfj3xnf_5bf660cb {
        @Allocation { source = "e_4gcakbfj3xnf"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_4jd6q60qazad_8153f92c {
        @Allocation { source = "e_4jd6q60qazad"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_4nbq2sg8ev52_e03e264a {
        @Allocation { source = "e_4nbq2sg8ev52"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_4qvsgte6gd24_e4805c0f {
        @Allocation { source = "e_4qvsgte6gd24"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_4tpnyc18chg2_14c85b74 {
        @Allocation { source = "e_4tpnyc18chg2"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_4y86y03t6z1r_84180b7d {
        @Allocation { source = "e_4y86y03t6z1r"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_4z25srdctn77_84180b7d {
        @Allocation { source = "e_4z25srdctn77"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_4zpe3v9n34ek_1d9a701e {
        @Allocation { source = "e_4zpe3v9n34ek"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_55ensjjwa5b4_bdd6f708 {
        @Allocation { source = "e_55ensjjwa5b4"; targetGlob = "src/{agent-integration,agent-channels,agent-paths,agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_55ensjjwa5b4_95f2e2b0 {
        @Allocation { source = "e_55ensjjwa5b4"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_56pzteyv4ce6_77b0ed7c {
        @Allocation { source = "e_56pzteyv4ce6"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_57b09rfbhree_d0a338b9 {
        @Allocation { source = "e_57b09rfbhree"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_582xs4chrezh_83c058c2 {
        @Allocation { source = "e_582xs4chrezh"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_5bn6b25g2wpf_bdd6f708 {
        @Allocation { source = "e_5bn6b25g2wpf"; targetGlob = "src/{agent-integration,agent-channels,agent-paths,agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_5bn6b25g2wpf_95f2e2b0 {
        @Allocation { source = "e_5bn6b25g2wpf"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_5c0xdhh83g6k_c5fae75f {
        @Allocation { source = "e_5c0xdhh83g6k"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_5rg3kcx9pexv_07a4c1ef {
        @Allocation { source = "e_5rg3kcx9pexv"; targetGlob = "src/webview/markdown/**"; }
    }
    allocation a_e_5rk9spje82kc_50571f54 {
        @Allocation { source = "e_5rk9spje82kc"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_5vp7g5bqgjc4_1d9a701e {
        @Allocation { source = "e_5vp7g5bqgjc4"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_5xqs5djcfjx9_feda391b {
        @Allocation { source = "e_5xqs5djcfjx9"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_5y2y1zxdev9q_23108e47 {
        @Allocation { source = "e_5y2y1zxdev9q"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_5zcj5emn43fh_8c584f24 {
        @Allocation { source = "e_5zcj5emn43fh"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure}.ts"; }
    }
    allocation a_e_64dc9xrstgzb_22ec104d {
        @Allocation { source = "e_64dc9xrstgzb"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_67bta9nc9p62_d615ef63 {
        @Allocation { source = "e_67bta9nc9p62"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_67bta9nc9p62_d2003e42 {
        @Allocation { source = "e_67bta9nc9p62"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_69hh3p666fyh_67858fe5 {
        @Allocation { source = "e_69hh3p666fyh"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_69w9jnrv1skg_5ada3f30 {
        @Allocation { source = "e_69w9jnrv1skg"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes}.ts"; }
    }
    allocation a_e_6c000w0ame0w_eb0bd847 {
        @Allocation { source = "e_6c000w0ame0w"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_6c000w0ame0w_a74eae18 {
        @Allocation { source = "e_6c000w0ame0w"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_6c000w0ame0w_57019d4c {
        @Allocation { source = "e_6c000w0ame0w"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_6dtdf5qqyjzz_927ec3ec {
        @Allocation { source = "e_6dtdf5qqyjzz"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_6fmvrsgrtq5w_36f688bd {
        @Allocation { source = "e_6fmvrsgrtq5w"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_6h4mx6v57js6_9c35ca38 {
        @Allocation { source = "e_6h4mx6v57js6"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_6hgc6s030j8f_d5233fcc {
        @Allocation { source = "e_6hgc6s030j8f"; target = "e_sm9p4sapf7f4"; targetPath = "src/requirements/protocol.ts"; targetSymbol = "src/requirements/protocol"; }
    }
    allocation a_e_6jkdnctwsd6v_a1bc1594 {
        @Allocation { source = "e_6jkdnctwsd6v"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_6jv8rdpanctw_2962ba5a {
        @Allocation { source = "e_6jv8rdpanctw"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_6k31g4bznxkp_e6212b59 {
        @Allocation { source = "e_6k31g4bznxkp"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member,props,settype,direction}.rs"; }
    }
    allocation a_e_6kb1kxask4n8_c5e687bb {
        @Allocation { source = "e_6kb1kxask4n8"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_6mywhjrpkbq7_e6f7392e {
        @Allocation { source = "e_6mywhjrpkbq7"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics}.ts"; }
    }
    allocation a_e_6p3v4nrnvx06_54365d82 {
        @Allocation { source = "e_6p3v4nrnvx06"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_6qh77g41jjv5_3b331676 {
        @Allocation { source = "e_6qh77g41jjv5"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_6s657c8hxgmt_d615ef63 {
        @Allocation { source = "e_6s657c8hxgmt"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_6s657c8hxgmt_d2003e42 {
        @Allocation { source = "e_6s657c8hxgmt"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_6v7cmf3cc142_bdd6f708 {
        @Allocation { source = "e_6v7cmf3cc142"; targetGlob = "src/{agent-integration,agent-channels,agent-paths,agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_6v7cmf3cc142_95f2e2b0 {
        @Allocation { source = "e_6v7cmf3cc142"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_6x6qzeydk3ny_b5f48eb7 {
        @Allocation { source = "e_6x6qzeydk3ny"; targetGlob = "src/webview/viewer/{data,load,levels,router}.ts"; }
    }
    allocation a_e_6yr0a7t96hkb_d0938b61 {
        @Allocation { source = "e_6yr0a7t96hkb"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_70x45d8xn00n_eb0bd847 {
        @Allocation { source = "e_70x45d8xn00n"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_70x45d8xn00n_a74eae18 {
        @Allocation { source = "e_70x45d8xn00n"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_70x45d8xn00n_57019d4c {
        @Allocation { source = "e_70x45d8xn00n"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_71kkbmdmhz4w_50571f54 {
        @Allocation { source = "e_71kkbmdmhz4w"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_741pw1bz5jpm_50dfdc2f {
        @Allocation { source = "e_741pw1bz5jpm"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_741pw1bz5jpm_c8ba2c8c {
        @Allocation { source = "e_741pw1bz5jpm"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_78860pq6gm28_9b62c291 {
        @Allocation { source = "e_78860pq6gm28"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_7ag0jy65s0ky_d0a338b9 {
        @Allocation { source = "e_7ag0jy65s0ky"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_7cpx8c4hmwgz_e6212b59 {
        @Allocation { source = "e_7cpx8c4hmwgz"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member,props,settype,direction}.rs"; }
    }
    allocation a_e_7dcryx4w1xga_77b0ed7c {
        @Allocation { source = "e_7dcryx4w1xga"; targetGlob = "crates/sysml-core/src/edit/{diagrams,list_names}.rs"; }
    }
    allocation a_e_7fnzrm71qbs1_18d6be1a {
        @Allocation { source = "e_7fnzrm71qbs1"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_7fnzrm71qbs1_6a71686a {
        @Allocation { source = "e_7fnzrm71qbs1"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_7hhx71wpkvar_5120e1d0 {
        @Allocation { source = "e_7hhx71wpkvar"; targetGlob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
    }
    allocation a_e_7jfejjfr92ea_d0a338b9 {
        @Allocation { source = "e_7jfejjfr92ea"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_7qj7jes0pzaa_d6472b95 {
        @Allocation { source = "e_7qj7jes0pzaa"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_7yvdcmwcds1p_01b31245 {
        @Allocation { source = "e_7yvdcmwcds1p"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_81dfzak3t844_bed6887a {
        @Allocation { source = "e_81dfzak3t844"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations,bar}.ts"; }
    }
    allocation a_e_81qcj378hq2b_7f7dd286 {
        @Allocation { source = "e_81qcj378hq2b"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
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
    allocation a_e_89a8z2240w7n_ba625221 {
        @Allocation { source = "e_89a8z2240w7n"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_89a8z2240w7n_c1dcaef9 {
        @Allocation { source = "e_89a8z2240w7n"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_8fvp9rxjmm3p_1d9a701e {
        @Allocation { source = "e_8fvp9rxjmm3p"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_8jfdw4fz7yqy_ba625221 {
        @Allocation { source = "e_8jfdw4fz7yqy"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_8jfdw4fz7yqy_c1dcaef9 {
        @Allocation { source = "e_8jfdw4fz7yqy"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_8kp70j87y0kj_0ba582a4 {
        @Allocation { source = "e_8kp70j87y0kj"; targetGlob = "src/requirements/{commands,controller,editor,configurations,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_8kpsy52m9afp_d5233fcc {
        @Allocation { source = "e_8kpsy52m9afp"; target = "e_sm9p4sapf7f4"; targetPath = "src/requirements/protocol.ts"; targetSymbol = "src/requirements/protocol"; }
    }
    allocation a_e_8q0ahemwm25t_f1bedda1 {
        @Allocation { source = "e_8q0ahemwm25t"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_8vr4a2y9qqgr_48c97aa8 {
        @Allocation { source = "e_8vr4a2y9qqgr"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_8xwyhw5z3hkm_71ad71c9 {
        @Allocation { source = "e_8xwyhw5z3hkm"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_8xwyhw5z3hkm_ea056448 {
        @Allocation { source = "e_8xwyhw5z3hkm"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_8xwyhw5z3hkm_aa2cce7f {
        @Allocation { source = "e_8xwyhw5z3hkm"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_904ytxdpyt10_36f688bd {
        @Allocation { source = "e_904ytxdpyt10"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_914m0yaavqnk_cd92abb7 {
        @Allocation { source = "e_914m0yaavqnk"; targetGlob = "scripts/{gallery-add,gallery-build,gallery-lib,gallery-viewer,viewer-data}.ts"; }
    }
    allocation a_e_95fds3k8r80g_01b31245 {
        @Allocation { source = "e_95fds3k8r80g"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_96rj9yp4tfdp_5bf660cb {
        @Allocation { source = "e_96rj9yp4tfdp"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_991mpr1c986h_c3f91ab9 {
        @Allocation { source = "e_991mpr1c986h"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_9afqr161y11e_c2a62805 {
        @Allocation { source = "e_9afqr161y11e"; targetGlob = "src/requirements/{matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_9afqr161y11e_2b0281d7 {
        @Allocation { source = "e_9afqr161y11e"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_9f5mhpftpgmw_54365d82 {
        @Allocation { source = "e_9f5mhpftpgmw"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_9gf6cgg1wk45_1d9a701e {
        @Allocation { source = "e_9gf6cgg1wk45"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_9hb1jq492cb1_12ac286d {
        @Allocation { source = "e_9hb1jq492cb1"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_9ht39pe41zbj_bd2217df {
        @Allocation { source = "e_9ht39pe41zbj"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_9kfkfb7nsbqs_193bc895 {
        @Allocation { source = "e_9kfkfb7nsbqs"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_9pmf10dj49as_feda391b {
        @Allocation { source = "e_9pmf10dj49as"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_9qeqw1dxaat8_d0a338b9 {
        @Allocation { source = "e_9qeqw1dxaat8"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_9tz1m54eph5q_1a9acde8 {
        @Allocation { source = "e_9tz1m54eph5q"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_9tz1m54eph5q_d867d25e {
        @Allocation { source = "e_9tz1m54eph5q"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_9y55ab3rj41s_fc68adbe {
        @Allocation { source = "e_9y55ab3rj41s"; targetGlob = "crates/sysml-physical/src/{run,tools}.rs"; }
    }
    allocation a_e_a2mtfs9yxwn9_94cdddc9 {
        @Allocation { source = "e_a2mtfs9yxwn9"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_a63wj1yvkbpx_d0938b61 {
        @Allocation { source = "e_a63wj1yvkbpx"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_a9qkve4c4s9c_8c584f24 {
        @Allocation { source = "e_a9qkve4c4s9c"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure}.ts"; }
    }
    allocation a_e_aapc84aq85w6_5ada3f30 {
        @Allocation { source = "e_aapc84aq85w6"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes}.ts"; }
    }
    allocation a_e_ad3cedsfd9gw_8c584f24 {
        @Allocation { source = "e_ad3cedsfd9gw"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure}.ts"; }
    }
    allocation a_e_afxajwe9tv9e_50571f54 {
        @Allocation { source = "e_afxajwe9tv9e"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_aj8mqvyj3wj6_e4805c0f {
        @Allocation { source = "e_aj8mqvyj3wj6"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_am66ycbn0fnv_f8ff985c {
        @Allocation { source = "e_am66ycbn0fnv"; target = "e_11jzhpqfbph4"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_am69abr45f89_9c27ac4d {
        @Allocation { source = "e_am69abr45f89"; targetGlob = "crates/sysml-physical/src/extract/**"; }
    }
    allocation a_e_am69abr45f89_50a52025 {
        @Allocation { source = "e_am69abr45f89"; target = "e_m5yd5rkqb3w7"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_awamj5m0y32q_78e98478 {
        @Allocation { source = "e_awamj5m0y32q"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_ayqkxrw17w4s_5eda9a4d {
        @Allocation { source = "e_ayqkxrw17w4s"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_azg4vwbv8qny_71ad71c9 {
        @Allocation { source = "e_azg4vwbv8qny"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_azg4vwbv8qny_ea056448 {
        @Allocation { source = "e_azg4vwbv8qny"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_azg4vwbv8qny_aa2cce7f {
        @Allocation { source = "e_azg4vwbv8qny"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_b0xmz72w5ery_927ec3ec {
        @Allocation { source = "e_b0xmz72w5ery"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_b64d5hc79naw_5eda9a4d {
        @Allocation { source = "e_b64d5hc79naw"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_b6n26pav75pe_5babf68c {
        @Allocation { source = "e_b6n26pav75pe"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_b8g0mbnqpj04_c2a62805 {
        @Allocation { source = "e_b8g0mbnqpj04"; targetGlob = "src/requirements/{matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_b8g0mbnqpj04_2b0281d7 {
        @Allocation { source = "e_b8g0mbnqpj04"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_bbs4yx17d44r_ba625221 {
        @Allocation { source = "e_bbs4yx17d44r"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_bbs4yx17d44r_c1dcaef9 {
        @Allocation { source = "e_bbs4yx17d44r"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_be2dewnx83a4_2200f141 {
        @Allocation { source = "e_be2dewnx83a4"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_bg88rty7bt30_29bfab5a {
        @Allocation { source = "e_bg88rty7bt30"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_bggpk9krv2qe_ba625221 {
        @Allocation { source = "e_bggpk9krv2qe"; targetGlob = "crates/sysml-core/src/diagram/{mod,groups,migrate}.rs"; }
    }
    allocation a_e_bggpk9krv2qe_c1dcaef9 {
        @Allocation { source = "e_bggpk9krv2qe"; target = "e_vtk9z28g0cqv"; targetPath = "crates/sysml-core/src/alloc_record.rs"; targetSymbol = "crates::sysml-core::alloc_record"; }
    }
    allocation a_e_bhd4n526qpmp_eb0bd847 {
        @Allocation { source = "e_bhd4n526qpmp"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_bhd4n526qpmp_a74eae18 {
        @Allocation { source = "e_bhd4n526qpmp"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_bhd4n526qpmp_57019d4c {
        @Allocation { source = "e_bhd4n526qpmp"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_bn2zeq2y42h3_7e2509f1 {
        @Allocation { source = "e_bn2zeq2y42h3"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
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
    allocation a_e_bxx5yap4sdde_feda391b {
        @Allocation { source = "e_bxx5yap4sdde"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_c12kgpw3jt7b_ef4bacef {
        @Allocation { source = "e_c12kgpw3jt7b"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_c18js3syghps_23108e47 {
        @Allocation { source = "e_c18js3syghps"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_c23thq0v1gpd_4a847086 {
        @Allocation { source = "e_c23thq0v1gpd"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_c2f9qkw2emm7_9c35ca38 {
        @Allocation { source = "e_c2f9qkw2emm7"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_c50mm9hsjhgr_feda391b {
        @Allocation { source = "e_c50mm9hsjhgr"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_c7acgpe23rm1_67858fe5 {
        @Allocation { source = "e_c7acgpe23rm1"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_c8w5ffdnf6n3_0c9b2a42 {
        @Allocation { source = "e_c8w5ffdnf6n3"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_c9wvbkg2ecay_4a847086 {
        @Allocation { source = "e_c9wvbkg2ecay"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_cbwcv15sr42d_1fdbfcd8 {
        @Allocation { source = "e_cbwcv15sr42d"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_ccevt581r4eg_1a393eb3 {
        @Allocation { source = "e_ccevt581r4eg"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_cch7s5p0tpr1_9c35ca38 {
        @Allocation { source = "e_cch7s5p0tpr1"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_cdqbrtd7ke1p_aa29d463 {
        @Allocation { source = "e_cdqbrtd7ke1p"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_cgnvrr4swzkp_c10c6d61 {
        @Allocation { source = "e_cgnvrr4swzkp"; targetGlob = "src/markdown/{plugin,preview}.ts"; }
    }
    allocation a_e_ck3qpzxm46ng_9c35ca38 {
        @Allocation { source = "e_ck3qpzxm46ng"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_cr7kff4h89gh_f1bedda1 {
        @Allocation { source = "e_cr7kff4h89gh"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_crrjm4n8kj8t_94cdddc9 {
        @Allocation { source = "e_crrjm4n8kj8t"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_ct6e58tw5920_2bf5f6f0 {
        @Allocation { source = "e_ct6e58tw5920"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_cy25wab0g9bt_fe4f1a35 {
        @Allocation { source = "e_cy25wab0g9bt"; targetGlob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
    }
    allocation a_e_d23bys8z4xk0_78e98478 {
        @Allocation { source = "e_d23bys8z4xk0"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_d2wddqtk6sr7_650375c2 {
        @Allocation { source = "e_d2wddqtk6sr7"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_dam5mxeva25v_50dfdc2f {
        @Allocation { source = "e_dam5mxeva25v"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_dam5mxeva25v_c8ba2c8c {
        @Allocation { source = "e_dam5mxeva25v"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_dcsrn7z9ygr2_d504208a {
        @Allocation { source = "e_dcsrn7z9ygr2"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene,view-input}.ts"; }
    }
    allocation a_e_dfxnb3s17k7x_e6212b59 {
        @Allocation { source = "e_dfxnb3s17k7x"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member,props,settype,direction}.rs"; }
    }
    allocation a_e_dgcm7ehc72kv_a1bc1594 {
        @Allocation { source = "e_dgcm7ehc72kv"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_dh4675eamtwc_b5f48eb7 {
        @Allocation { source = "e_dh4675eamtwc"; targetGlob = "src/webview/viewer/{data,load,levels,router}.ts"; }
    }
    allocation a_e_djbrq73k976t_aa29d463 {
        @Allocation { source = "e_djbrq73k976t"; targetGlob = "crates/sysml-core/src/model/**"; }
    }
    allocation a_e_djr5cev28twp_54710faf {
        @Allocation { source = "e_djr5cev28twp"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_dnzde3msh3a4_bdd6f708 {
        @Allocation { source = "e_dnzde3msh3a4"; targetGlob = "src/{agent-integration,agent-channels,agent-paths,agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_dnzde3msh3a4_95f2e2b0 {
        @Allocation { source = "e_dnzde3msh3a4"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_dpwp2jeen5fq_d6472b95 {
        @Allocation { source = "e_dpwp2jeen5fq"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_dq3m3pbjv7zh_94cdddc9 {
        @Allocation { source = "e_dq3m3pbjv7zh"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_dsdjhch81erv_7e2509f1 {
        @Allocation { source = "e_dsdjhch81erv"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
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
    allocation a_e_dyxmqz6ykkw7_78e98478 {
        @Allocation { source = "e_dyxmqz6ykkw7"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_e5e62fx37dj7_1d9a701e {
        @Allocation { source = "e_e5e62fx37dj7"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_e5fh77rkjekp_bed6887a {
        @Allocation { source = "e_e5fh77rkjekp"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations,bar}.ts"; }
    }
    allocation a_e_e9q0zdwwdrk3_55b2ad54 {
        @Allocation { source = "e_e9q0zdwwdrk3"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_ec8qchtdmy8p_eb0bd847 {
        @Allocation { source = "e_ec8qchtdmy8p"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_ec8qchtdmy8p_a74eae18 {
        @Allocation { source = "e_ec8qchtdmy8p"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_ec8qchtdmy8p_57019d4c {
        @Allocation { source = "e_ec8qchtdmy8p"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_eedm4es7fk22_6c1d3072 {
        @Allocation { source = "e_eedm4es7fk22"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_eghymh6xmtw5_f870a033 {
        @Allocation { source = "e_eghymh6xmtw5"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_eghymh6xmtw5_f431b52c {
        @Allocation { source = "e_eghymh6xmtw5"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_eh0cc27xhvmg_c7063f60 {
        @Allocation { source = "e_eh0cc27xhvmg"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_eh0cc27xhvmg_0c5aa883 {
        @Allocation { source = "e_eh0cc27xhvmg"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_eh0cc27xhvmg_14b7de24 {
        @Allocation { source = "e_eh0cc27xhvmg"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_ekydsgjry8yg_cd92abb7 {
        @Allocation { source = "e_ekydsgjry8yg"; targetGlob = "scripts/{gallery-add,gallery-build,gallery-lib,gallery-viewer,viewer-data}.ts"; }
    }
    allocation a_e_en7yek497fxd_83c058c2 {
        @Allocation { source = "e_en7yek497fxd"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_escq29j3tpn6_dcc97c9a {
        @Allocation { source = "e_escq29j3tpn6"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_et48r7y67byj_29bfab5a {
        @Allocation { source = "e_et48r7y67byj"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_etpd0nrhw6nj_eb0bd847 {
        @Allocation { source = "e_etpd0nrhw6nj"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_etpd0nrhw6nj_a74eae18 {
        @Allocation { source = "e_etpd0nrhw6nj"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_etpd0nrhw6nj_57019d4c {
        @Allocation { source = "e_etpd0nrhw6nj"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_ewexga31gn8e_dcc97c9a {
        @Allocation { source = "e_ewexga31gn8e"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_ewnyqmmysyac_5babf68c {
        @Allocation { source = "e_ewnyqmmysyac"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_ey4ck4q5gwkb_5bf660cb {
        @Allocation { source = "e_ey4ck4q5gwkb"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_f0vq77mv4cwx_33944e61 {
        @Allocation { source = "e_f0vq77mv4cwx"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_f0wa537f59st_67858fe5 {
        @Allocation { source = "e_f0wa537f59st"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_f1y5dn0w2bed_c7063f60 {
        @Allocation { source = "e_f1y5dn0w2bed"; targetGlob = "src/tree/{outline-view,properties-view,search-view}.ts"; }
    }
    allocation a_e_f1y5dn0w2bed_0c5aa883 {
        @Allocation { source = "e_f1y5dn0w2bed"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_f1y5dn0w2bed_14b7de24 {
        @Allocation { source = "e_f1y5dn0w2bed"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_f334qwbx539c_eb0bd847 {
        @Allocation { source = "e_f334qwbx539c"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_f334qwbx539c_a74eae18 {
        @Allocation { source = "e_f334qwbx539c"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_f334qwbx539c_57019d4c {
        @Allocation { source = "e_f334qwbx539c"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_f8jzyh8bnmew_a1bc1594 {
        @Allocation { source = "e_f8jzyh8bnmew"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_fa22t32js5bg_5eda9a4d {
        @Allocation { source = "e_fa22t32js5bg"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_fcqyza7tp7cr_a1bc1594 {
        @Allocation { source = "e_fcqyza7tp7cr"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_fef9ae24dkmh_8c584f24 {
        @Allocation { source = "e_fef9ae24dkmh"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure}.ts"; }
    }
    allocation a_e_fm2vp9ebp70f_0187b729 {
        @Allocation { source = "e_fm2vp9ebp70f"; targetGlob = "scripts/{check-vsix,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_fm2vp9ebp70f_d433052b {
        @Allocation { source = "e_fm2vp9ebp70f"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_fss2eyp383ds_29bfab5a {
        @Allocation { source = "e_fss2eyp383ds"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_ftr5g4yydphf_193bc895 {
        @Allocation { source = "e_ftr5g4yydphf"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_fxhkc94yhapb_2bf5f6f0 {
        @Allocation { source = "e_fxhkc94yhapb"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_fyr9501jzrvc_e03e264a {
        @Allocation { source = "e_fyr9501jzrvc"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_gbxh3q986e8v_50571f54 {
        @Allocation { source = "e_gbxh3q986e8v"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_gcqv9qyfp8s8_5ada3f30 {
        @Allocation { source = "e_gcqv9qyfp8s8"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes}.ts"; }
    }
    allocation a_e_gdb47nwpqca0_4a847086 {
        @Allocation { source = "e_gdb47nwpqca0"; targetGlob = "crates/sysml-ls/src/{hub,socket,winpipe}.rs"; }
    }
    allocation a_e_gdtjk3yyw8nm_f1bedda1 {
        @Allocation { source = "e_gdtjk3yyw8nm"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_gkkhns2txc04_bd2217df {
        @Allocation { source = "e_gkkhns2txc04"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_gq02vxv1thr5_0187b729 {
        @Allocation { source = "e_gq02vxv1thr5"; targetGlob = "scripts/{check-vsix,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_gq02vxv1thr5_d433052b {
        @Allocation { source = "e_gq02vxv1thr5"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_gsz5gqecm93p_feda391b {
        @Allocation { source = "e_gsz5gqecm93p"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_h2qnq5axd596_650375c2 {
        @Allocation { source = "e_h2qnq5axd596"; targetGlob = "crates/sysml-cli/src/{check_cmd,fmt_cmd}.rs"; }
    }
    allocation a_e_h4sckvj0j3x5_1d9a701e {
        @Allocation { source = "e_h4sckvj0j3x5"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_h64jt09wv6n0_c179b56a {
        @Allocation { source = "e_h64jt09wv6n0"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_h8gjg1ft8hk3_2bf5f6f0 {
        @Allocation { source = "e_h8gjg1ft8hk3"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_h9ktnasvk4n8_9c35ca38 {
        @Allocation { source = "e_h9ktnasvk4n8"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_hc23gew2397d_3b331676 {
        @Allocation { source = "e_hc23gew2397d"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_hd8cs91z35gx_50571f54 {
        @Allocation { source = "e_hd8cs91z35gx"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_hh8v159xnzjk_33944e61 {
        @Allocation { source = "e_hh8v159xnzjk"; target = "e_8qc55gcy8hzw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api"; }
    }
    allocation a_e_hhhvrbdzvde0_88451103 {
        @Allocation { source = "e_hhhvrbdzvde0"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_hpnnyf9zgem5_29bfab5a {
        @Allocation { source = "e_hpnnyf9zgem5"; targetGlob = "crates/sysml-core/src/ids/**"; }
    }
    allocation a_e_hr5464y2n8mh_c5e687bb {
        @Allocation { source = "e_hr5464y2n8mh"; target = "e_4tphp2drkpca"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list"; }
    }
    allocation a_e_hsd02pggn8n8_0187b729 {
        @Allocation { source = "e_hsd02pggn8n8"; targetGlob = "scripts/{check-vsix,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_hsd02pggn8n8_d433052b {
        @Allocation { source = "e_hsd02pggn8n8"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_hsx9psyjzy1a_e4805c0f {
        @Allocation { source = "e_hsx9psyjzy1a"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_hsy07m6m9eqq_9c35ca38 {
        @Allocation { source = "e_hsy07m6m9eqq"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_hxytb1j99x3q_8c584f24 {
        @Allocation { source = "e_hxytb1j99x3q"; targetGlob = "src/webview/diagram/{renderer,svg,legend,marker,summary,swimlanes,group-hulls,cull,zoom-detail,focus,reveal,export-map,arial-measure}.ts"; }
    }
    allocation a_e_hy95txm9156z_84180b7d {
        @Allocation { source = "e_hy95txm9156z"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_j3ct7w67mtw0_9c35ca38 {
        @Allocation { source = "e_j3ct7w67mtw0"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_j4e14ww6efr2_83c058c2 {
        @Allocation { source = "e_j4e14ww6efr2"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_j6p34ver5v6t_5babf68c {
        @Allocation { source = "e_j6p34ver5v6t"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_j8e3y6vqrr0v_48c97aa8 {
        @Allocation { source = "e_j8e3y6vqrr0v"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_j9sz1bg9cg82_07a4c1ef {
        @Allocation { source = "e_j9sz1bg9cg82"; targetGlob = "src/webview/markdown/**"; }
    }
    allocation a_e_je5femnhjjn6_eb0bd847 {
        @Allocation { source = "e_je5femnhjjn6"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_je5femnhjjn6_a74eae18 {
        @Allocation { source = "e_je5femnhjjn6"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_je5femnhjjn6_57019d4c {
        @Allocation { source = "e_je5femnhjjn6"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_je668hdzd2hz_8153f92c {
        @Allocation { source = "e_je668hdzd2hz"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_jk6yxdfk7qm8_193bc895 {
        @Allocation { source = "e_jk6yxdfk7qm8"; targetGlob = "src/tree/{tree-model,tree-provider,filters,options,related,project-roots,hold-selection,rescan-scheduler,drop}.ts"; }
    }
    allocation a_e_jmsvvr8wwdyf_6c585e56 {
        @Allocation { source = "e_jmsvvr8wwdyf"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_jr3nqs91e4d0_12ac286d {
        @Allocation { source = "e_jr3nqs91e4d0"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_jrks3g84x2fd_1fdbfcd8 {
        @Allocation { source = "e_jrks3g84x2fd"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_jtq9tk76nb54_fc68adbe {
        @Allocation { source = "e_jtq9tk76nb54"; targetGlob = "crates/sysml-physical/src/{run,tools}.rs"; }
    }
    allocation a_e_jxqzfydzmyfn_fe4f1a35 {
        @Allocation { source = "e_jxqzfydzmyfn"; targetGlob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
    }
    allocation a_e_jxybz6cvfyxb_d0a338b9 {
        @Allocation { source = "e_jxybz6cvfyxb"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_jyavbx39wmf6_6c1d3072 {
        @Allocation { source = "e_jyavbx39wmf6"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_k0atbg5efk2p_99d58584 {
        @Allocation { source = "e_k0atbg5efk2p"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_k1yanvfg5d5p_c2a62805 {
        @Allocation { source = "e_k1yanvfg5d5p"; targetGlob = "src/requirements/{matrix-shape,configurations-shape}.ts"; }
    }
    allocation a_e_k1yanvfg5d5p_2b0281d7 {
        @Allocation { source = "e_k1yanvfg5d5p"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_k2a97h9vq0dh_bdd6f708 {
        @Allocation { source = "e_k2a97h9vq0dh"; targetGlob = "src/{agent-integration,agent-channels,agent-paths,agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_k2a97h9vq0dh_95f2e2b0 {
        @Allocation { source = "e_k2a97h9vq0dh"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_k58mej22me11_5babf68c {
        @Allocation { source = "e_k58mej22me11"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_k6q354h9sd9w_83c058c2 {
        @Allocation { source = "e_k6q354h9sd9w"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_kccj1ck72jv4_e6f7392e {
        @Allocation { source = "e_kccj1ck72jv4"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics}.ts"; }
    }
    allocation a_e_kcsgwvmfp4e8_e6212b59 {
        @Allocation { source = "e_kcsgwvmfp4e8"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member,props,settype,direction}.rs"; }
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
    allocation a_e_kn3cd121rddx_0187b729 {
        @Allocation { source = "e_kn3cd121rddx"; targetGlob = "scripts/{check-vsix,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_kn3cd121rddx_d433052b {
        @Allocation { source = "e_kn3cd121rddx"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_ksxpcj9gnp5k_e6f7392e {
        @Allocation { source = "e_ksxpcj9gnp5k"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics}.ts"; }
    }
    allocation a_e_kvemvdxdj81d_feda391b {
        @Allocation { source = "e_kvemvdxdj81d"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_kxpf1emrkp05_23108e47 {
        @Allocation { source = "e_kxpf1emrkp05"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_ky65sny12bg6_e4805c0f {
        @Allocation { source = "e_ky65sny12bg6"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_m5r2pjas8t0y_9b62c291 {
        @Allocation { source = "e_m5r2pjas8t0y"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_m74nb19j0d0b_afa47e79 {
        @Allocation { source = "e_m74nb19j0d0b"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_m83q60r3khg8_c3f91ab9 {
        @Allocation { source = "e_m83q60r3khg8"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_m873h7jrg6n8_18d6be1a {
        @Allocation { source = "e_m873h7jrg6n8"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_m873h7jrg6n8_6a71686a {
        @Allocation { source = "e_m873h7jrg6n8"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_m8bf03dmg485_d6472b95 {
        @Allocation { source = "e_m8bf03dmg485"; targetGlob = "crates/sysml-core/src/tools/{dodaf,dodaf_checks,dodaf_gen,dodaf_tables}.rs"; }
    }
    allocation a_e_m8zkjpybnc7t_1d9a701e {
        @Allocation { source = "e_m8zkjpybnc7t"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_m9v66aehzzh1_94cdddc9 {
        @Allocation { source = "e_m9v66aehzzh1"; targetGlob = "src/model-service/{service,server-ops,kinds,support,undo,delete-file,browser}.ts"; }
    }
    allocation a_e_man5j9rntavp_6c585e56 {
        @Allocation { source = "e_man5j9rntavp"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_memcsvqs1mz2_b6cfc0b1 {
        @Allocation { source = "e_memcsvqs1mz2"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_mfea8341ttha_eb0bd847 {
        @Allocation { source = "e_mfea8341ttha"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_mfea8341ttha_a74eae18 {
        @Allocation { source = "e_mfea8341ttha"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_mfea8341ttha_57019d4c {
        @Allocation { source = "e_mfea8341ttha"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_mwbm18scqxyq_b03274fa {
        @Allocation { source = "e_mwbm18scqxyq"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_mxgnqpkc7aa4_9b62c291 {
        @Allocation { source = "e_mxgnqpkc7aa4"; targetGlob = "crates/sysml-cli/src/{diagram_check_cmd,diagrams_cmd}.rs"; }
    }
    allocation a_e_mykjdgmtshad_50571f54 {
        @Allocation { source = "e_mykjdgmtshad"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_n1sdaedj52ks_cd92abb7 {
        @Allocation { source = "e_n1sdaedj52ks"; targetGlob = "scripts/{gallery-add,gallery-build,gallery-lib,gallery-viewer,viewer-data}.ts"; }
    }
    allocation a_e_ncrntmdpzq1g_0187b729 {
        @Allocation { source = "e_ncrntmdpzq1g"; targetGlob = "scripts/{check-vsix,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_ncrntmdpzq1g_d433052b {
        @Allocation { source = "e_ncrntmdpzq1g"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_nefqgt716mce_0ba582a4 {
        @Allocation { source = "e_nefqgt716mce"; targetGlob = "src/requirements/{commands,controller,editor,configurations,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_ngfr13dgh5jz_086e5475 {
        @Allocation { source = "e_ngfr13dgh5jz"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_nh5j07apgw8g_d0938b61 {
        @Allocation { source = "e_nh5j07apgw8g"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_njtzr1ntd5da_497f03bb {
        @Allocation { source = "e_njtzr1ntd5da"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_nx8202r6abmc_1fdbfcd8 {
        @Allocation { source = "e_nx8202r6abmc"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_nxb80qry2z6f_23108e47 {
        @Allocation { source = "e_nxb80qry2z6f"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_nxkh1yshvb6k_5ada3f30 {
        @Allocation { source = "e_nxkh1yshvb6k"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes}.ts"; }
    }
    allocation a_e_ny6yp82k9e16_ac5771e5 {
        @Allocation { source = "e_ny6yp82k9e16"; target = "e_0qvbk6res4f2"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids"; }
    }
    allocation a_e_nzdx720mefeb_e6212b59 {
        @Allocation { source = "e_nzdx720mefeb"; targetGlob = "crates/sysml-core/src/edit/{mod,text,decl,insert,refs,refscan,comment,add_element,add_member,props,settype,direction}.rs"; }
    }
    allocation a_e_p7jg3mp6ffdx_23108e47 {
        @Allocation { source = "e_p7jg3mp6ffdx"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_pd010zahzb4e_54710faf {
        @Allocation { source = "e_pd010zahzb4e"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_pepgwhpkbd3y_0187b729 {
        @Allocation { source = "e_pepgwhpkbd3y"; targetGlob = "scripts/{check-vsix,generate-manifest,generate-skills,package-targets}.ts"; }
    }
    allocation a_e_pepgwhpkbd3y_d433052b {
        @Allocation { source = "e_pepgwhpkbd3y"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_pfxt13wpqwnn_99d58584 {
        @Allocation { source = "e_pfxt13wpqwnn"; targetGlob = "crates/sysml-core/src/{lexer,syntax_kind,cst}.rs"; }
    }
    allocation a_e_pqjpmdhyh7b5_e9dd15f7 {
        @Allocation { source = "e_pqjpmdhyh7b5"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_prpfs57x6ag2_0ba582a4 {
        @Allocation { source = "e_prpfs57x6ag2"; targetGlob = "src/requirements/{commands,controller,editor,configurations,document-markdown,intent-guard}.ts"; }
    }
    allocation a_e_przdrymef6jf_f1e6a419 {
        @Allocation { source = "e_przdrymef6jf"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_pt2v7ea9mfg1_6c585e56 {
        @Allocation { source = "e_pt2v7ea9mfg1"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_pxqb0cstanz4_c5fae75f {
        @Allocation { source = "e_pxqb0cstanz4"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_pyyg99fe1p7g_1fdbfcd8 {
        @Allocation { source = "e_pyyg99fe1p7g"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_q6rf7xb48er9_88451103 {
        @Allocation { source = "e_q6rf7xb48er9"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_qb6x86kb5skd_78e98478 {
        @Allocation { source = "e_qb6x86kb5skd"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_qrjypajn4m4b_71ad71c9 {
        @Allocation { source = "e_qrjypajn4m4b"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_qrjypajn4m4b_ea056448 {
        @Allocation { source = "e_qrjypajn4m4b"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_qrjypajn4m4b_aa2cce7f {
        @Allocation { source = "e_qrjypajn4m4b"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_qtcmd5nqsw02_1d9a701e {
        @Allocation { source = "e_qtcmd5nqsw02"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_qvx6kjhxy312_927ec3ec {
        @Allocation { source = "e_qvx6kjhxy312"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_qwa7dnjjs5zd_1a9acde8 {
        @Allocation { source = "e_qwa7dnjjs5zd"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_qwa7dnjjs5zd_d867d25e {
        @Allocation { source = "e_qwa7dnjjs5zd"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_r17ce04w2vqb_5120e1d0 {
        @Allocation { source = "e_r17ce04w2vqb"; targetGlob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
    }
    allocation a_e_r2a6dbwy4ejf_9c35ca38 {
        @Allocation { source = "e_r2a6dbwy4ejf"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_rjgc6gfbxz6v_50dfdc2f {
        @Allocation { source = "e_rjgc6gfbxz6v"; targetGlob = "src/diagram/agent/**"; }
    }
    allocation a_e_rjgc6gfbxz6v_c8ba2c8c {
        @Allocation { source = "e_rjgc6gfbxz6v"; targetGlob = "src/diagram/{agent-service,agent-guards,build-diagrams,describe,gesture-drop}.ts"; }
    }
    allocation a_e_rq59hxye7e1c_9c35ca38 {
        @Allocation { source = "e_rq59hxye7e1c"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_s19p96dtf5tp_54365d82 {
        @Allocation { source = "e_s19p96dtf5tp"; targetGlob = "crates/sysml-cli/src/{headless,discovery}.rs"; }
    }
    allocation a_e_s4bfh53sxxh1_5eda9a4d {
        @Allocation { source = "e_s4bfh53sxxh1"; targetGlob = "src/tree/{new-entry-flow,new-entry,templates,create-relationship,library-commands,symbols}.ts"; }
    }
    allocation a_e_sbpxb50zdber_fc68adbe {
        @Allocation { source = "e_sbpxb50zdber"; targetGlob = "crates/sysml-physical/src/{run,tools}.rs"; }
    }
    allocation a_e_sd4vb8hm96es_fe4f1a35 {
        @Allocation { source = "e_sd4vb8hm96es"; targetGlob = "src/webview/viewer/{main,details,outline,select,view}.ts"; }
    }
    allocation a_e_sd8k8bgnhhdq_23108e47 {
        @Allocation { source = "e_sd8k8bgnhhdq"; target = "e_ewp4aj6vndwt"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd"; }
    }
    allocation a_e_sd93ndy6pmyq_71ad71c9 {
        @Allocation { source = "e_sd93ndy6pmyq"; targetGlob = "src/mcp/{bridge-core,bridge-main}.ts"; }
    }
    allocation a_e_sd93ndy6pmyq_ea056448 {
        @Allocation { source = "e_sd93ndy6pmyq"; target = "e_fg2z7mrjhcc9"; targetPath = "src/mcp-bridge.ts"; targetSymbol = "src/mcp-bridge"; }
    }
    allocation a_e_sd93ndy6pmyq_aa2cce7f {
        @Allocation { source = "e_sd93ndy6pmyq"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_sgw6wagtmpwt_eb0bd847 {
        @Allocation { source = "e_sgw6wagtmpwt"; targetGlob = "crates/sysml-core/src/tools/diagram_tools/**"; }
    }
    allocation a_e_sgw6wagtmpwt_a74eae18 {
        @Allocation { source = "e_sgw6wagtmpwt"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_sgw6wagtmpwt_57019d4c {
        @Allocation { source = "e_sgw6wagtmpwt"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_shstqk4e2xtw_01b31245 {
        @Allocation { source = "e_shstqk4e2xtw"; targetGlob = ".github/workflows/*.yml"; }
    }
    allocation a_e_sp7yq316h61n_50571f54 {
        @Allocation { source = "e_sp7yq316h61n"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_sr8p7a6df02q_36f688bd {
        @Allocation { source = "e_sr8p7a6df02q"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_st6n6ptj71e2_88451103 {
        @Allocation { source = "e_st6n6ptj71e2"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_st6sc9v3bbeq_1c5ea0a9 {
        @Allocation { source = "e_st6sc9v3bbeq"; targetGlob = "scripts/{install,test-install}.sh"; }
    }
    allocation a_e_sth6esa5yz4y_e9dd15f7 {
        @Allocation { source = "e_sth6esa5yz4y"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_sv1186zjwn0f_e03e264a {
        @Allocation { source = "e_sv1186zjwn0f"; targetGlob = "src/dodaf/{plan,checks,mapping,library,allocation,structure,diagram-builds}.ts"; }
    }
    allocation a_e_svemp6dsgm52_1f404b22 {
        @Allocation { source = "e_svemp6dsgm52"; targetGlob = "crates/sysml-physical/src/{config,library,lib}.rs"; }
    }
    allocation a_e_swcetpnjzahj_55b2ad54 {
        @Allocation { source = "e_swcetpnjzahj"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools}.rs"; }
    }
    allocation a_e_swthm5envszt_6c585e56 {
        @Allocation { source = "e_swthm5envszt"; targetGlob = "src/webview/diagram/{layout,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,sequence-layout,selection-layout,group-placement}.ts"; }
    }
    allocation a_e_t09sjwkde53g_3b331676 {
        @Allocation { source = "e_t09sjwkde53g"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_t1byjbqh7s40_bd2217df {
        @Allocation { source = "e_t1byjbqh7s40"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_t260909zn63w_6c1d3072 {
        @Allocation { source = "e_t260909zn63w"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_t4a8drw3hqk1_6c1d3072 {
        @Allocation { source = "e_t4a8drw3hqk1"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_t62yeyvtfkaf_67858fe5 {
        @Allocation { source = "e_t62yeyvtfkaf"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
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
    allocation a_e_tc8zhnf9wb2w_f1bedda1 {
        @Allocation { source = "e_tc8zhnf9wb2w"; targetGlob = "src/mcp/{server,server-controller,discovery,tool-contract}.ts"; }
    }
    allocation a_e_tfadnnwgee8x_9c27ac4d {
        @Allocation { source = "e_tfadnnwgee8x"; targetGlob = "crates/sysml-physical/src/extract/**"; }
    }
    allocation a_e_tfadnnwgee8x_50a52025 {
        @Allocation { source = "e_tfadnnwgee8x"; target = "e_m5yd5rkqb3w7"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_tmvt0dbqcvza_6c1d3072 {
        @Allocation { source = "e_tmvt0dbqcvza"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_tnb3g198rzxr_1a9acde8 {
        @Allocation { source = "e_tnb3g198rzxr"; targetGlob = "src/dodaf/tables/**"; }
    }
    allocation a_e_tnb3g198rzxr_d867d25e {
        @Allocation { source = "e_tnb3g198rzxr"; targetGlob = "src/dodaf/{generate,document,render,dodaf-tools,command-flow,commands,workspace-files}.ts"; }
    }
    allocation a_e_tr863hpj9848_14c85b74 {
        @Allocation { source = "e_tr863hpj9848"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_trjzdfm7p96y_bed6887a {
        @Allocation { source = "e_trjzdfm7p96y"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations,bar}.ts"; }
    }
    allocation a_e_ttx0ajwdz3ah_6c1d3072 {
        @Allocation { source = "e_ttx0ajwdz3ah"; targetGlob = "src/client/{index,supervisor,restart-policy,core-setting,reverse-requests,project-options,project-gate,project-commands}.ts"; }
    }
    allocation a_e_txc6np0vb5vy_b03274fa {
        @Allocation { source = "e_txc6np0vb5vy"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_txgwfkp5q0rp_f8ff985c {
        @Allocation { source = "e_txgwfkp5q0rp"; target = "e_11jzhpqfbph4"; targetPath = "tools/parser-reference/gate.ts"; targetSymbol = "tools/parser-reference/gate"; }
    }
    allocation a_e_tzes808f8mhy_1a393eb3 {
        @Allocation { source = "e_tzes808f8mhy"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_v18ms5qpyd4t_1d9a701e {
        @Allocation { source = "e_v18ms5qpyd4t"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_v77hnzhdw4f0_2bf5f6f0 {
        @Allocation { source = "e_v77hnzhdw4f0"; targetGlob = "src/shared/{diagram-format,diagram-groups,folder-change,nest-family,reference-key,requirement-kind,shorthand-parse,terminator}.ts"; }
    }
    allocation a_e_vas8w1jsne23_b6cfc0b1 {
        @Allocation { source = "e_vas8w1jsne23"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_vdrg1cpyaq0w_67858fe5 {
        @Allocation { source = "e_vdrg1cpyaq0w"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_vdzhqapx8n15_b6cfc0b1 {
        @Allocation { source = "e_vdzhqapx8n15"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_vffbrkhd6h2x_b6cfc0b1 {
        @Allocation { source = "e_vffbrkhd6h2x"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_vjw2tvq0cm9c_b03274fa {
        @Allocation { source = "e_vjw2tvq0cm9c"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_vm5wthe492bp_78e98478 {
        @Allocation { source = "e_vm5wthe492bp"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_vpep7nkcn3sm_83c058c2 {
        @Allocation { source = "e_vpep7nkcn3sm"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_vr6h8yzgqvqs_67858fe5 {
        @Allocation { source = "e_vr6h8yzgqvqs"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_vrb95xk8h7he_d0a338b9 {
        @Allocation { source = "e_vrb95xk8h7he"; targetGlob = "src/diagram/{diagram-editor,commands,new-diagram,build-command,group-commands,style-commands,visibility-commands,write-file,write-uri,open-phases,nav-history,origins,clipboard,crossing-store,diagram-index,naming,selection-follow,read-settled,intent-check}.ts"; }
    }
    allocation a_e_vsja0n2kvtga_50571f54 {
        @Allocation { source = "e_vsja0n2kvtga"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_vwkpgexjh9dg_dcc97c9a {
        @Allocation { source = "e_vwkpgexjh9dg"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_w2dy5bkkrbe5_2d07127a {
        @Allocation { source = "e_w2dy5bkkrbe5"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_w84pcx915whn_d068c893 {
        @Allocation { source = "e_w84pcx915whn"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_w85h83wdss6r_22ec104d {
        @Allocation { source = "e_w85h83wdss6r"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_wentfwh3p9s1_67858fe5 {
        @Allocation { source = "e_wentfwh3p9s1"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_wm2jredkjazx_14c85b74 {
        @Allocation { source = "e_wm2jredkjazx"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_wna3ned7yxt5_88451103 {
        @Allocation { source = "e_wna3ned7yxt5"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_wpptyjgfbs39_1d9a701e {
        @Allocation { source = "e_wpptyjgfbs39"; targetGlob = "crates/sysml-core/src/tools/{mod,schema,service,write,read,guide_tool}.rs"; }
    }
    allocation a_e_wrsv5avhwm87_1fdbfcd8 {
        @Allocation { source = "e_wrsv5avhwm87"; targetGlob = "crates/sysml-core/src/{project,dependencies,resolver,glob}.rs"; }
    }
    allocation a_e_wtkp70j1n406_afa47e79 {
        @Allocation { source = "e_wtkp70j1n406"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_ww39fgcdzqnh_b03274fa {
        @Allocation { source = "e_ww39fgcdzqnh"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_x25kzr679vrv_1a393eb3 {
        @Allocation { source = "e_x25kzr679vrv"; targetGlob = "src/client/{server-index,model-readers,documents-index,model-requests,model-tree}.ts"; }
    }
    allocation a_e_x3t74n10vbbn_d615ef63 {
        @Allocation { source = "e_x3t74n10vbbn"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_x3t74n10vbbn_d2003e42 {
        @Allocation { source = "e_x3t74n10vbbn"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_x62j4t9a6zng_b03274fa {
        @Allocation { source = "e_x62j4t9a6zng"; targetGlob = "src/model-service/{vscode-host,diagram-changes,interactive,commands,index}.ts"; }
    }
    allocation a_e_x6ecsmr3psxa_d615ef63 {
        @Allocation { source = "e_x6ecsmr3psxa"; targetGlob = "src/requirements/{layout,gaps,markdown}.ts"; }
    }
    allocation a_e_x6ecsmr3psxa_d2003e42 {
        @Allocation { source = "e_x6ecsmr3psxa"; targetGlob = "src/webview/requirements/{main,selection,focus,doc-menu}.ts"; }
    }
    allocation a_e_xdzvn0d7z3kn_9c27ac4d {
        @Allocation { source = "e_xdzvn0d7z3kn"; targetGlob = "crates/sysml-physical/src/extract/**"; }
    }
    allocation a_e_xdzvn0d7z3kn_50a52025 {
        @Allocation { source = "e_xdzvn0d7z3kn"; target = "e_m5yd5rkqb3w7"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_xevxs01kvf0w_e6f7392e {
        @Allocation { source = "e_xevxs01kvf0w"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics}.ts"; }
    }
    allocation a_e_xgjh80k0pbh8_50571f54 {
        @Allocation { source = "e_xgjh80k0pbh8"; targetGlob = "crates/sysml-core/src/edit/{connect,kinds,specialize,redefine,shorthand,repair,tagging,expression}.rs"; }
    }
    allocation a_e_xmvedxe12tze_5bf660cb {
        @Allocation { source = "e_xmvedxe12tze"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_xpkdgb9bz0h6_bdd6f708 {
        @Allocation { source = "e_xpkdgb9bz0h6"; targetGlob = "src/{agent-integration,agent-channels,agent-paths,agent-ui-driver,command-events}.ts"; }
    }
    allocation a_e_xpkdgb9bz0h6_95f2e2b0 {
        @Allocation { source = "e_xpkdgb9bz0h6"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_xq4rw628d5yk_d504208a {
        @Allocation { source = "e_xq4rw628d5yk"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene,view-input}.ts"; }
    }
    allocation a_e_xx5q53vwc225_7e2509f1 {
        @Allocation { source = "e_xx5q53vwc225"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_xy7m0tvjmqpm_497f03bb {
        @Allocation { source = "e_xy7m0tvjmqpm"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_y1xj71nj0ss0_14c85b74 {
        @Allocation { source = "e_y1xj71nj0ss0"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_y47ngbdhx1tz_497f03bb {
        @Allocation { source = "e_y47ngbdhx1tz"; targetGlob = "crates/sysml-core/src/parser/**"; }
    }
    allocation a_e_y4b1xsnhvtdc_b5f48eb7 {
        @Allocation { source = "e_y4b1xsnhvtdc"; targetGlob = "src/webview/viewer/{data,load,levels,router}.ts"; }
    }
    allocation a_e_y5h47rnbzfw8_5120e1d0 {
        @Allocation { source = "e_y5h47rnbzfw8"; targetGlob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
    }
    allocation a_e_y5yp7dw6zvek_feda391b {
        @Allocation { source = "e_y5yp7dw6zvek"; targetGlob = "crates/sysml-core/src/edit/{behavior,behavior_model,use_case,variability}.rs"; }
    }
    allocation a_e_y7nr31d4ses7_f870a033 {
        @Allocation { source = "e_y7nr31d4ses7"; targetGlob = "src/webview/shared/**"; }
    }
    allocation a_e_y7nr31d4ses7_f431b52c {
        @Allocation { source = "e_y7nr31d4ses7"; target = "e_r4jy6r74caz2"; targetPath = "src/ui-gestures.ts"; targetSymbol = "src/ui-gestures"; }
    }
    allocation a_e_y8fn36m6sqhd_18d6be1a {
        @Allocation { source = "e_y8fn36m6sqhd"; targetGlob = "src/diagnostics/**"; }
    }
    allocation a_e_y8fn36m6sqhd_6a71686a {
        @Allocation { source = "e_y8fn36m6sqhd"; target = "e_5htn5qqbyg8y"; targetPath = "src/diagram/lint.ts"; targetSymbol = "src/diagram/lint"; }
    }
    allocation a_e_y94e71btv5mt_086e5475 {
        @Allocation { source = "e_y94e71btv5mt"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
    }
    allocation a_e_y95dz23590tx_bed6887a {
        @Allocation { source = "e_y95dz23590tx"; targetGlob = "src/webview/diagram/{tools,panels,path-strip,relations,bar}.ts"; }
    }
    allocation a_e_ya5wjmmxe13y_3b331676 {
        @Allocation { source = "e_ya5wjmmxe13y"; targetGlob = "src/diagram/{view-model,protocol,lane-plan,spoken,palette,outline,route-fit,authoring}.ts"; }
    }
    allocation a_e_yb1t527xbe5r_2200f141 {
        @Allocation { source = "e_yb1t527xbe5r"; target = "e_s02rdmrzkfm5"; targetPath = "crates/sysml-ls/src/documents.rs"; targetSymbol = "crates::sysml-ls::documents"; }
    }
    allocation a_e_ybw44vvyx4jg_67858fe5 {
        @Allocation { source = "e_ybw44vvyx4jg"; targetGlob = "crates/sysml-core/src/edit/{rename,move_member,nest,duplicate,export_package,find_replace,follow,delete,delete_impact}.rs"; }
    }
    allocation a_e_yf9ewxpz2b32_88451103 {
        @Allocation { source = "e_yf9ewxpz2b32"; targetGlob = "src/client/{plan-requests,rename-save,format-commands,format-host,sync-open-documents,disk-change-notice,workspace-files}.ts"; }
    }
    allocation a_e_yfsnk98t0q02_2962ba5a {
        @Allocation { source = "e_yfsnk98t0q02"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_ygzr98yydgk3_5babf68c {
        @Allocation { source = "e_ygzr98yydgk3"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_yqqf1nk449n5_e6f7392e {
        @Allocation { source = "e_yqqf1nk449n5"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,snap,loops,geometry,metrics}.ts"; }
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
    allocation a_e_z13pp3hwh4fp_c3f91ab9 {
        @Allocation { source = "e_z13pp3hwh4fp"; targetGlob = "crates/sysml-core/src/{snapshot,snapshot_codec,cache}.rs"; }
    }
    allocation a_e_z1c4j74p87yr_1c5ea0a9 {
        @Allocation { source = "e_z1c4j74p87yr"; targetGlob = "scripts/{install,test-install}.sh"; }
    }
    allocation a_e_z2yh0d1ktr64_12ac286d {
        @Allocation { source = "e_z2yh0d1ktr64"; targetGlob = "src/shared/model/**"; }
    }
    allocation a_e_z5nmn0zekwe2_d504208a {
        @Allocation { source = "e_z5nmn0zekwe2"; targetGlob = "src/webview/diagram/{interaction,connect,align,arrange,guides,lasso,scene,view-input}.ts"; }
    }
    allocation a_e_za3y3qxnc94z_e4805c0f {
        @Allocation { source = "e_za3y3qxnc94z"; targetGlob = "src/agent-tools/**"; }
    }
    allocation a_e_zat5gpsfe8aj_dcc97c9a {
        @Allocation { source = "e_zat5gpsfe8aj"; targetGlob = "crates/sysml-core/src/{assist,inlay}.rs"; }
    }
    allocation a_e_zatxjr5wek0b_2962ba5a {
        @Allocation { source = "e_zatxjr5wek0b"; targetGlob = "crates/sysml-core/src/{manifest,lock}.rs"; }
    }
    allocation a_e_zbd2jebcp3vk_5babf68c {
        @Allocation { source = "e_zbd2jebcp3vk"; targetGlob = "crates/sysml-cli/src/{main,args,help,envelope,commands}.rs"; }
    }
    allocation a_e_zfym8f10yx4v_7f7dd286 {
        @Allocation { source = "e_zfym8f10yx4v"; target = "e_1hh584tjmpr4"; targetPath = "crates/sysml-core/src/lib.rs"; targetSymbol = "crates::sysml-core"; }
    }
    allocation a_e_zg3cd5rqbnav_9c35ca38 {
        @Allocation { source = "e_zg3cd5rqbnav"; targetGlob = "crates/sysml-core/src/tools/{edit_tools,behavior_tools,package_tools}.rs"; }
    }
    allocation a_e_zjf2gz2cx4de_e9dd15f7 {
        @Allocation { source = "e_zjf2gz2cx4de"; target = "e_9xk08kr4e0c3"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar"; }
    }
    allocation a_e_zqd1wzb7db1s_c5fae75f {
        @Allocation { source = "e_zqd1wzb7db1s"; targetGlob = "crates/sysml-core/src/{workspace,engine,pipeline}.rs"; }
    }
    allocation a_e_zth3mpsccfwe_d068c893 {
        @Allocation { source = "e_zth3mpsccfwe"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_zve1j16rayva_ac5771e5 {
        @Allocation { source = "e_zve1j16rayva"; target = "e_0qvbk6res4f2"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids"; }
    }
}
