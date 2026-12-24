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
    allocation a_e_043f3a1nyv7y_6f9c507f {
        @Allocation { source = "e_043f3a1nyv7y"; target = "e_r163vdre9eqq"; targetPath = "crates/sysml-core/src/tools/requirements_model.rs"; targetSymbol = "crates::sysml-core::tools::requirements_model::matrix_text"; }
    }
    allocation a_e_043f3a1nyv7y_ac3b923a {
        @Allocation { source = "e_043f3a1nyv7y"; target = "e_zcsv7wy83kpm"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools"; }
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
    allocation a_e_09rt3q2scngf_b0ebeabe {
        @Allocation { source = "e_09rt3q2scngf"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_09rt3q2scngf_2988658b {
        @Allocation { source = "e_09rt3q2scngf"; target = "e_kf1v4ta82d5a"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg#buildSvg"; }
    }
    allocation a_e_0bkx809t1y0y_7aa43682 {
        @Allocation { source = "e_0bkx809t1y0y"; target = "e_npbgpwrn8v8d"; targetPath = "crates/sysml-core/src/tools/edit_tools.rs"; targetSymbol = "crates::sysml-core::tools::edit_tools"; }
    }
    allocation a_e_0k02rdjsvjxr_d16f8b63 {
        @Allocation { source = "e_0k02rdjsvjxr"; target = "e_szjb0k57xn29"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::element"; }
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
    allocation a_e_0vz4kc0bkg8w_5bf660cb {
        @Allocation { source = "e_0vz4kc0bkg8w"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_0vz4kc0bkg8w_afa47e79 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_0vz4kc0bkg8w_4301f2b0 {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_nvzy0ze28w4y"; targetPath = "crates/sysml-core/src/format/mod.rs"; targetSymbol = "crates::sysml-core::format"; }
    }
    allocation a_e_0vz4kc0bkg8w_1b7790db {
        @Allocation { source = "e_0vz4kc0bkg8w"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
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
    allocation a_e_16579hbkqh6s_dc230987 {
        @Allocation { source = "e_16579hbkqh6s"; target = "e_d8zh623xdama"; targetPath = "src/shared/model/behavior.ts"; targetSymbol = "src/shared/model/behavior#analyze"; }
    }
    allocation a_e_16579hbkqh6s_bc0170fa {
        @Allocation { source = "e_16579hbkqh6s"; target = "e_p1m3aewzeg07"; targetPath = "src/shared/model/behavior.ts"; targetSymbol = "src/shared/model/behavior#interactionOf"; }
    }
    allocation a_e_16579hbkqh6s_c7655231 {
        @Allocation { source = "e_16579hbkqh6s"; target = "e_t33q798zxmt2"; targetPath = "src/shared/model/behavior.ts"; targetSymbol = "src/shared/model/behavior#stateActions"; }
    }
    allocation a_e_1896hfqzc83m_a44ba368 {
        @Allocation { source = "e_1896hfqzc83m"; target = "e_3vbdys421kjm"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_1896hfqzc83m_25877b49 {
        @Allocation { source = "e_1896hfqzc83m"; target = "e_a4v7sv2x84mn"; targetPath = "src/agent-tools/ui-support.ts"; targetSymbol = "src/agent-tools/ui-support#validateCommandArgs"; }
    }
    allocation a_e_1896hfqzc83m_a4a1d5bc {
        @Allocation { source = "e_1896hfqzc83m"; target = "e_yz4p5jf5mdsp"; targetPath = "src/agent-tools/ui-support.ts"; targetSymbol = "src/agent-tools/ui-support#isAllowedCommand"; }
    }
    allocation a_e_19a9hqe0adsd_83c058c2 {
        @Allocation { source = "e_19a9hqe0adsd"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_1a7zfm1tpevk_1f404b22 {
        @Allocation { source = "e_1a7zfm1tpevk"; targetGlob = "crates/sysml-physical/src/{config,library,lib}.rs"; }
    }
    allocation a_e_1b8t5t93tmhm_3947484b {
        @Allocation { source = "e_1b8t5t93tmhm"; target = "e_89h5s5tead5n"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::remove"; }
    }
    allocation a_e_1b8t5t93tmhm_77ff9f12 {
        @Allocation { source = "e_1b8t5t93tmhm"; target = "e_ne0vmkmed3xv"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::add"; }
    }
    allocation a_e_1e7yae1s2yy9_997f018a {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_3cegfnbtjj27"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_1e7yae1s2yy9_08d39486 {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_1e7yae1s2yy9_a5c732b0 {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_1e7yae1s2yy9_95a615c6 {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_1e7yae1s2yy9_efccd65f {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_1e7yae1s2yy9_9a167860 {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_1e7yae1s2yy9_9031b374 {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_1e7yae1s2yy9_4b4a6d3d {
        @Allocation { source = "e_1e7yae1s2yy9"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
    }
    allocation a_e_1ey38e3f7yj8_14c85b74 {
        @Allocation { source = "e_1ey38e3f7yj8"; targetGlob = "src/webview/diagram/{key-modes,keymap,shortcuts,find,menu,inline-input,names}.ts"; }
    }
    allocation a_e_1hfdbec3c2qb_40be3115 {
        @Allocation { source = "e_1hfdbec3c2qb"; targetGlob = "src/requirements/{commands,controller,editor,document-markdown,intent-guard,artifact-path,artifact-server}.ts"; }
    }
    allocation a_e_1jmsdq567kzy_95a615c6 {
        @Allocation { source = "e_1jmsdq567kzy"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_1pwzx0cysekf_927ec3ec {
        @Allocation { source = "e_1pwzx0cysekf"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_1qwpyh9bpd7r_67d8f42a {
        @Allocation { source = "e_1qwpyh9bpd7r"; target = "e_gby9aaxhkarz"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check::format_drift"; }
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
    allocation a_e_255nkz5apmnz_bf942d23 {
        @Allocation { source = "e_255nkz5apmnz"; target = "e_fsew03zdrmrc"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider#registerCursorSync"; }
    }
    allocation a_e_261vr66zgnr4_96619cb6 {
        @Allocation { source = "e_261vr66zgnr4"; target = "e_04kf3v548gr6"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list::build_tool"; }
    }
    allocation a_e_261vr66zgnr4_4ba944fa {
        @Allocation { source = "e_261vr66zgnr4"; target = "e_4cfpmdqb7x5k"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list::list_build"; }
    }
    allocation a_e_261vr66zgnr4_6d567a7d {
        @Allocation { source = "e_261vr66zgnr4"; target = "e_j26xp8w1v33j"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list"; }
    }
    allocation a_e_265rvxhdx1zv_021f3613 {
        @Allocation { source = "e_265rvxhdx1zv"; target = "e_4wwm459we0vd"; targetPath = "crates/sysml-cli/src/diagrams_cmd.rs"; targetSymbol = "crates::sysml-cli::diagrams_cmd"; }
    }
    allocation a_e_26nyxj40a56k_2ad59f45 {
        @Allocation { source = "e_26nyxj40a56k"; target = "e_nep1wdgjkryb"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::documentation"; }
    }
    allocation a_e_26nyxj40a56k_3f301605 {
        @Allocation { source = "e_26nyxj40a56k"; target = "e_s43ydkdc5hpw"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::description"; }
    }
    allocation a_e_26nyxj40a56k_4afebd60 {
        @Allocation { source = "e_26nyxj40a56k"; target = "e_yqj21sc1hn18"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::icon_key"; }
    }
    allocation a_e_27tyz01nard7_c88e4680 {
        @Allocation { source = "e_27tyz01nard7"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_2avt1hnxt7md_3ce0d634 {
        @Allocation { source = "e_2avt1hnxt7md"; targetGlob = "src/diagram/{view-model,type-names,protocol,selection-turns,layout-routes,lane-plan,spoken,palette,outline,route-fit,authoring,row-address}.ts"; }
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
    allocation a_e_2gcw0j5tmgjn_6f4e7cc6 {
        @Allocation { source = "e_2gcw0j5tmgjn"; target = "e_4ber0whwwz2y"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list::entries_of_json"; }
    }
    allocation a_e_2gcw0j5tmgjn_2b2cb82f {
        @Allocation { source = "e_2gcw0j5tmgjn"; target = "e_5b1m4ec6hpt4"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list::merged_text"; }
    }
    allocation a_e_2gcw0j5tmgjn_8ac8d0f3 {
        @Allocation { source = "e_2gcw0j5tmgjn"; target = "e_dh685jxjwsjh"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list::list_text"; }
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
    allocation a_e_2krkx7vaq7cp_673089d0 {
        @Allocation { source = "e_2krkx7vaq7cp"; target = "e_wnp046k2qrc0"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check::rename_problems"; }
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
    allocation a_e_2rzr6mfj5kh6_e20ba079 {
        @Allocation { source = "e_2rzr6mfj5kh6"; target = "e_cwatt0at9jkg"; targetPath = "crates/sysml-core/src/init.rs"; targetSymbol = "crates::sysml-core::init::resolve"; }
    }
    allocation a_e_2s516nq1bdd4_997f018a {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_3cegfnbtjj27"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_2s516nq1bdd4_36cc9660 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_2s516nq1bdd4_08d39486 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_2s516nq1bdd4_183f3f04 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_5wvd9xbxqdqv"; targetPath = "crates/sysml-core/src/edit/delete_impact.rs"; targetSymbol = "crates::sysml-core::edit::delete_impact::format_delete_impact"; }
    }
    allocation a_e_2s516nq1bdd4_d0938b61 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_2s516nq1bdd4_847cd57c {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_985m77414p77"; targetPath = "crates/sysml-core/src/edit/delete_impact.rs"; targetSymbol = "crates::sysml-core::edit::delete_impact::plan_delete_impact"; }
    }
    allocation a_e_2s516nq1bdd4_afc87fd2 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_byqgmp9b9882"; targetPath = "crates/sysml-core/src/edit/delete.rs"; targetSymbol = "crates::sysml-core::edit::delete"; }
    }
    allocation a_e_2s516nq1bdd4_a5c732b0 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_2s516nq1bdd4_f5717984 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_2s516nq1bdd4_95a615c6 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_2s516nq1bdd4_efccd65f {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_2s516nq1bdd4_e4f73650 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_2s516nq1bdd4_5386177e {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
    }
    allocation a_e_2s516nq1bdd4_9a167860 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_2s516nq1bdd4_9031b374 {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_2s516nq1bdd4_4b4a6d3d {
        @Allocation { source = "e_2s516nq1bdd4"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
    }
    allocation a_e_2srmn4qwh5gv_7b3dd0ce {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_2srmn4qwh5gv_beed462a {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_m34rjpykcx47"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model#childNodes"; }
    }
    allocation a_e_2srmn4qwh5gv_45ee5cce {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_qhtv9re97xar"; targetPath = "src/tree/options.ts"; targetSymbol = "src/tree/options"; }
    }
    allocation a_e_2srmn4qwh5gv_d0f8df4e {
        @Allocation { source = "e_2srmn4qwh5gv"; target = "e_r16ydgtvh5se"; targetPath = "src/tree/project-roots.ts"; targetSymbol = "src/tree/project-roots#treeRoots"; }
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
    allocation a_e_32ef3ws3kdc4_45cfedb9 {
        @Allocation { source = "e_32ef3ws3kdc4"; target = "e_10gzpxqk01tf"; targetPath = "crates/sysml-core/src/tools/requirements_model.rs"; targetSymbol = "crates::sysml-core::tools::requirements_model::document_markdown"; }
    }
    allocation a_e_32ef3ws3kdc4_ac3b923a {
        @Allocation { source = "e_32ef3ws3kdc4"; target = "e_zcsv7wy83kpm"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools"; }
    }
    allocation a_e_330xen4208gp_de6f4b4c {
        @Allocation { source = "e_330xen4208gp"; targetGlob = "scripts/{gallery-add,gallery-lib}.ts"; }
    }
    allocation a_e_330xen4208gp_48c97aa8 {
        @Allocation { source = "e_330xen4208gp"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_330xen4208gp_0cad20bf {
        @Allocation { source = "e_330xen4208gp"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_330xen4208gp_39cbc375 {
        @Allocation { source = "e_330xen4208gp"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_330xen4208gp_1a69b454 {
        @Allocation { source = "e_330xen4208gp"; target = "e_e36jr5dq3ynk"; targetPath = "src/diagram/inside.ts"; targetSymbol = "src/diagram/inside"; }
    }
    allocation a_e_330xen4208gp_4f33d634 {
        @Allocation { source = "e_330xen4208gp"; target = "e_g9m1bh0h3dnz"; targetPath = "scripts/viewer-data.ts"; targetSymbol = "scripts/viewer-data"; }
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
    allocation a_e_37se792zyvhp_95f2e2b0 {
        @Allocation { source = "e_37se792zyvhp"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_37se792zyvhp_e1cd1f00 {
        @Allocation { source = "e_37se792zyvhp"; target = "e_ed5ssjb4jrq9"; targetPath = "src/dodaf/checks.ts"; targetSymbol = "src/dodaf/checks"; }
    }
    allocation a_e_37se792zyvhp_eacce720 {
        @Allocation { source = "e_37se792zyvhp"; target = "e_hm23149bgv2n"; targetPath = "src/dodaf/plan.ts"; targetSymbol = "src/dodaf/plan"; }
    }
    allocation a_e_37se792zyvhp_9aeebe2c {
        @Allocation { source = "e_37se792zyvhp"; target = "e_y7ec3vm4ja81"; targetPath = "src/dodaf/dodaf-tools.ts"; targetSymbol = "src/dodaf/dodaf-tools"; }
    }
    allocation a_e_37se792zyvhp_9be4f010 {
        @Allocation { source = "e_37se792zyvhp"; target = "e_zn9ffabwj8eg"; targetPath = "src/dodaf/library.ts"; targetSymbol = "src/dodaf/library"; }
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
    allocation a_e_3mg5qapbf57a_aa14fa0b {
        @Allocation { source = "e_3mg5qapbf57a"; target = "e_8m3s9pdg2584"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest::bundled_libraries"; }
    }
    allocation a_e_3mg5qapbf57a_cc036c52 {
        @Allocation { source = "e_3mg5qapbf57a"; target = "e_jqj0khjrmqjw"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest::bundled_projects"; }
    }
    allocation a_e_3phqyckbaeds_c179b56a {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_3phqyckbaeds_0b7153fa {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_1b0ew9tqmxjf"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#createAndOpen"; }
    }
    allocation a_e_3phqyckbaeds_9cd1d656 {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_2b48y8n9x201"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#performedSteps"; }
    }
    allocation a_e_3phqyckbaeds_08d39486 {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_3phqyckbaeds_5888fc34 {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_bn1tk1trq7ns"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create"; }
    }
    allocation a_e_3phqyckbaeds_a674e126 {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_bwxv6p6v44sv"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#newDiagram"; }
    }
    allocation a_e_3phqyckbaeds_233a89ad {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_cv9zgs6n4yqw"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#addElements"; }
    }
    allocation a_e_3phqyckbaeds_b0ebeabe {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_3phqyckbaeds_95a615c6 {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_3phqyckbaeds_450237bc {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_jqd5bs9svfa2"; targetPath = "src/diagram/edits.ts"; targetSymbol = "src/diagram/edits"; }
    }
    allocation a_e_3phqyckbaeds_2988658b {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_kf1v4ta82d5a"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg#buildSvg"; }
    }
    allocation a_e_3phqyckbaeds_b5d32c9e {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_t33a96t0vq7r"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#createDiagram"; }
    }
    allocation a_e_3phqyckbaeds_9a167860 {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_3phqyckbaeds_3ac1c3c8 {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_xwqp312gnbfh"; targetPath = "src/diagram/new-diagram.ts"; targetSymbol = "src/diagram/new-diagram"; }
    }
    allocation a_e_3phqyckbaeds_4b4a6d3d {
        @Allocation { source = "e_3phqyckbaeds"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
    }
    allocation a_e_3skphezfxq6g_91ea50b7 {
        @Allocation { source = "e_3skphezfxq6g"; target = "e_fns4z3fjy4zr"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs"; }
    }
    allocation a_e_3t11m383pxxr_95a615c6 {
        @Allocation { source = "e_3t11m383pxxr"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_3te98361sq1j_d08f2c2b {
        @Allocation { source = "e_3te98361sq1j"; target = "e_5rwvpcvabcqs"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate::validate_document"; }
    }
    allocation a_e_3te98361sq1j_0963e214 {
        @Allocation { source = "e_3te98361sq1j"; target = "e_ww6d14mcra8d"; targetPath = "crates/sysml-core/src/validate.rs"; targetSymbol = "crates::sysml-core::validate::validate_document_with"; }
    }
    allocation a_e_3tkzs9k4kmg7_47f39bb3 {
        @Allocation { source = "e_3tkzs9k4kmg7"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_3v7sbn0c8wy1_b31e75e8 {
        @Allocation { source = "e_3v7sbn0c8wy1"; target = "e_zw6ff7mfcy89"; targetPath = "src/webview/diagram/marker.ts"; targetSymbol = "src/webview/diagram/marker"; }
    }
    allocation a_e_3vcvx4f7b3pm_0cad20bf {
        @Allocation { source = "e_3vcvx4f7b3pm"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_3vcvx4f7b3pm_33975e8c {
        @Allocation { source = "e_3vcvx4f7b3pm"; target = "e_hnb3fcfs9f5y"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::project_hint"; }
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
    allocation a_e_40630ew7s0dy_60404c7f {
        @Allocation { source = "e_40630ew7s0dy"; target = "e_e7cpwm8vq8bs"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run::check_dir"; }
    }
    allocation a_e_4305cy1y6xsn_2da7f75d {
        @Allocation { source = "e_4305cy1y6xsn"; target = "e_t6fsqn11e3q3"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements::plan_derivation"; }
    }
    allocation a_e_4305cy1y6xsn_f6c7a62d {
        @Allocation { source = "e_4305cy1y6xsn"; target = "e_xnx69wr8tpd2"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements::plan_verify"; }
    }
    allocation a_e_4305cy1y6xsn_39d27eca {
        @Allocation { source = "e_4305cy1y6xsn"; target = "e_zkcq463w0bq7"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements::plan_remove_satisfy"; }
    }
    allocation a_e_46pgyrgwnq7s_12693222 {
        @Allocation { source = "e_46pgyrgwnq7s"; target = "e_g4a58dm8njr5"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list::list_check"; }
    }
    allocation a_e_4ahcq387x0n7_c179b56a {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_4ahcq387x0n7_d15e20b0 {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_9s402kqcab52"; targetPath = "src/webview/shared/announce.ts"; targetSymbol = "src/webview/shared/announce"; }
    }
    allocation a_e_4ahcq387x0n7_041b974e {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_eqkxhgr8445x"; targetPath = "src/webview/diagram/keymap.ts"; targetSymbol = "src/webview/diagram/keymap"; }
    }
    allocation a_e_4ahcq387x0n7_95a615c6 {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_4ahcq387x0n7_450237bc {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_jqd5bs9svfa2"; targetPath = "src/diagram/edits.ts"; targetSymbol = "src/diagram/edits"; }
    }
    allocation a_e_4ahcq387x0n7_b4f52acc {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_mcgg015hjrtn"; targetPath = "src/webview/diagram/names.ts"; targetSymbol = "src/webview/diagram/names"; }
    }
    allocation a_e_4ahcq387x0n7_c74a7a10 {
        @Allocation { source = "e_4ahcq387x0n7"; target = "e_qjzvh9cjnw5h"; targetPath = "src/webview/diagram/key-modes.ts"; targetSymbol = "src/webview/diagram/key-modes"; }
    }
    allocation a_e_4b471hasdnfe_1970452c {
        @Allocation { source = "e_4b471hasdnfe"; targetGlob = "crates/sysml-core/src/{manifest,lock,init}.rs"; }
    }
    allocation a_e_4c2ec8zmp08f_95a615c6 {
        @Allocation { source = "e_4c2ec8zmp08f"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_4cbwg5f0xqfb_0cad20bf {
        @Allocation { source = "e_4cbwg5f0xqfb"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_4cf5bajer2rg_020ebe79 {
        @Allocation { source = "e_4cf5bajer2rg"; targetGlob = "src/webview/diagram/{layout,keep-routes,layout-groups,layout-lines,layout-score,layout-size,layout-strategies,auto-layout,route-simplify,sequence-layout,selection-layout,group-placement}.ts"; }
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
    allocation a_e_4em3netzd35q_14e9b271 {
        @Allocation { source = "e_4em3netzd35q"; target = "e_w09bgztn4ecj"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list::build_lines"; }
    }
    allocation a_e_4ent4z91zhcg_1f07f298 {
        @Allocation { source = "e_4ent4z91zhcg"; target = "e_rfkwqnsbfemp"; targetPath = "src/diagram/visibility-commands.ts"; targetSymbol = "src/diagram/visibility-commands"; }
    }
    allocation a_e_4f51q12cwe8m_83c058c2 {
        @Allocation { source = "e_4f51q12cwe8m"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_4gqzg2rz04ks_af943e4b {
        @Allocation { source = "e_4gqzg2rz04ks"; target = "e_qncgn04f5rq7"; targetPath = "architecture/tools/plan.py"; targetSymbol = "architecture/tools/plan.py"; }
    }
    allocation a_e_4hnxcqp5wnx3_792f4ab6 {
        @Allocation { source = "e_4hnxcqp5wnx3"; target = "e_2mvx6g9e862y"; targetPath = "src/webview/requirements/doc-menu.ts"; targetSymbol = "src/webview/requirements/doc-menu#menuItems"; }
    }
    allocation a_e_4hnxcqp5wnx3_c88e4680 {
        @Allocation { source = "e_4hnxcqp5wnx3"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_4nbq2sg8ev52_eacce720 {
        @Allocation { source = "e_4nbq2sg8ev52"; target = "e_hm23149bgv2n"; targetPath = "src/dodaf/plan.ts"; targetSymbol = "src/dodaf/plan"; }
    }
    allocation a_e_4qvsgte6gd24_a44ba368 {
        @Allocation { source = "e_4qvsgte6gd24"; target = "e_3vbdys421kjm"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_4rhjpf4ya2wa_04712c2c {
        @Allocation { source = "e_4rhjpf4ya2wa"; target = "e_fqv5j1myx9zf"; targetPath = "src/diagram/selection-turns.ts"; targetSymbol = "src/diagram/selection-turns"; }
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
    allocation a_e_4y86y03t6z1r_f93634ff {
        @Allocation { source = "e_4y86y03t6z1r"; target = "e_y3vdwycecnbd"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check::check"; }
    }
    allocation a_e_4z25srdctn77_84180b7d {
        @Allocation { source = "e_4z25srdctn77"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_4znsta4zyx1z_af943e4b {
        @Allocation { source = "e_4znsta4zyx1z"; target = "e_qncgn04f5rq7"; targetPath = "architecture/tools/plan.py"; targetSymbol = "architecture/tools/plan.py"; }
    }
    allocation a_e_4zpe3v9n34ek_3abd84b2 {
        @Allocation { source = "e_4zpe3v9n34ek"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_52bjyyrpngdx_95a615c6 {
        @Allocation { source = "e_52bjyyrpngdx"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_52m67vy3ygk2_e783acca {
        @Allocation { source = "e_52m67vy3ygk2"; target = "e_z5b8qtemb35g"; targetPath = "scripts/gallery-viewer.ts"; targetSymbol = "scripts/gallery-viewer"; }
    }
    allocation a_e_52p14f37ns7s_eb6a6774 {
        @Allocation { source = "e_52p14f37ns7s"; targetGlob = "src/diagram/{write-file,write-uri}.ts"; }
    }
    allocation a_e_52p14f37ns7s_96619cb6 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_04kf3v548gr6"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list::build_tool"; }
    }
    allocation a_e_52p14f37ns7s_c179b56a {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_52p14f37ns7s_4ba944fa {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_4cfpmdqb7x5k"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list::list_build"; }
    }
    allocation a_e_52p14f37ns7s_95f2e2b0 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_52p14f37ns7s_f0620b7e {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_a8fm67h738pe"; targetPath = "src/diagram/build-diagrams.ts"; targetSymbol = "src/diagram/build-diagrams"; }
    }
    allocation a_e_52p14f37ns7s_6d567a7d {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_j26xp8w1v33j"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list"; }
    }
    allocation a_e_52p14f37ns7s_83c058c2 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_52p14f37ns7s_95f7f3c8 {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_qprwazdqxspq"; targetPath = "src/diagram/build-command.ts"; targetSymbol = "src/diagram/build-command"; }
    }
    allocation a_e_52p14f37ns7s_1b7790db {
        @Allocation { source = "e_52p14f37ns7s"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_56pzteyv4ce6_34dff976 {
        @Allocation { source = "e_56pzteyv4ce6"; target = "e_3es1z56vrdt1"; targetPath = "crates/sysml-core/src/edit/list_names.rs"; targetSymbol = "crates::sysml-core::edit::list_names::after_delete"; }
    }
    allocation a_e_56pzteyv4ce6_527b0abd {
        @Allocation { source = "e_56pzteyv4ce6"; target = "e_803xx1hjwtk5"; targetPath = "crates/sysml-core/src/edit/list_names.rs"; targetSymbol = "crates::sysml-core::edit::list_names::after_map"; }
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
    allocation a_e_5c192vy903xz_5f9f519e {
        @Allocation { source = "e_5c192vy903xz"; targetGlob = "crates/sysml-core/src/edit/{props,settype,direction}.rs"; }
    }
    allocation a_e_5c192vy903xz_0c5aa883 {
        @Allocation { source = "e_5c192vy903xz"; targetGlob = "src/webview/properties/**"; }
    }
    allocation a_e_5c192vy903xz_997f018a {
        @Allocation { source = "e_5c192vy903xz"; target = "e_3cegfnbtjj27"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_5c192vy903xz_36cc9660 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_5c192vy903xz_08d39486 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_5c192vy903xz_d0938b61 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_5c192vy903xz_a5c732b0 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_5c192vy903xz_f5717984 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_5c192vy903xz_95a615c6 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_5c192vy903xz_efccd65f {
        @Allocation { source = "e_5c192vy903xz"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_5c192vy903xz_2d07127a {
        @Allocation { source = "e_5c192vy903xz"; target = "e_kybf4zpn2ddk"; targetPath = "src/model-service/properties.ts"; targetSymbol = "src/model-service/properties"; }
    }
    allocation a_e_5c192vy903xz_5386177e {
        @Allocation { source = "e_5c192vy903xz"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
    }
    allocation a_e_5c192vy903xz_ca641c40 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_tjbp1xma6t4d"; targetPath = "src/tree/properties-view.ts"; targetSymbol = "src/tree/properties-view"; }
    }
    allocation a_e_5c192vy903xz_9a167860 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_5c192vy903xz_9031b374 {
        @Allocation { source = "e_5c192vy903xz"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_5c192vy903xz_4b4a6d3d {
        @Allocation { source = "e_5c192vy903xz"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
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
    allocation a_e_5j7epbcqb0ag_b498d370 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_fbesrwx2mbkt"; targetPath = "src/client/rename-save.ts"; targetSymbol = "src/client/rename-save"; }
    }
    allocation a_e_5j7epbcqb0ag_83c058c2 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_5j7epbcqb0ag_b6cfc0b1 {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_qnje3khz3php"; targetPath = "crates/sysml-core/src/nav.rs"; targetSymbol = "crates::sysml-core::nav"; }
    }
    allocation a_e_5j7epbcqb0ag_1b7790db {
        @Allocation { source = "e_5j7epbcqb0ag"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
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
    allocation a_e_5xqs5djcfjx9_4637e0b0 {
        @Allocation { source = "e_5xqs5djcfjx9"; target = "e_6582v19t6ez7"; targetPath = "crates/sysml-core/src/edit/variability.rs"; targetSymbol = "crates::sysml-core::edit::variability::plan_create_variation"; }
    }
    allocation a_e_5xqs5djcfjx9_06bfcea3 {
        @Allocation { source = "e_5xqs5djcfjx9"; target = "e_dhez5pvr1prg"; targetPath = "crates/sysml-core/src/edit/variability.rs"; targetSymbol = "crates::sysml-core::edit::variability::plan_add_variant"; }
    }
    allocation a_e_5xqs5djcfjx9_cd8be248 {
        @Allocation { source = "e_5xqs5djcfjx9"; target = "e_ttqeqtzm64ec"; targetPath = "crates/sysml-core/src/edit/variability.rs"; targetSymbol = "crates::sysml-core::edit::variability::plan_set_variant"; }
    }
    allocation a_e_5y2y1zxdev9q_b4c12a11 {
        @Allocation { source = "e_5y2y1zxdev9q"; target = "e_a5ap2j6g30mg"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::init"; }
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
    allocation a_e_6bcx924rg2wk_c179b56a {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_6bcx924rg2wk_9cd1d656 {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_2b48y8n9x201"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#performedSteps"; }
    }
    allocation a_e_6bcx924rg2wk_5888fc34 {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_bn1tk1trq7ns"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create"; }
    }
    allocation a_e_6bcx924rg2wk_233a89ad {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_cv9zgs6n4yqw"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#addElements"; }
    }
    allocation a_e_6bcx924rg2wk_1a1c42ed {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_d1dnjd90nsa6"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#openInside"; }
    }
    allocation a_e_6bcx924rg2wk_1a69b454 {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_e36jr5dq3ynk"; targetPath = "src/diagram/inside.ts"; targetSymbol = "src/diagram/inside"; }
    }
    allocation a_e_6bcx924rg2wk_95a615c6 {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_6bcx924rg2wk_5aa57efa {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_sj9cebcpjqrr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#goUp"; }
    }
    allocation a_e_6bcx924rg2wk_b5d32c9e {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_t33a96t0vq7r"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#createDiagram"; }
    }
    allocation a_e_6bcx924rg2wk_e84a7af8 {
        @Allocation { source = "e_6bcx924rg2wk"; target = "e_tb3fwbbehe2a"; targetPath = "src/webview/diagram/path-strip.ts"; targetSymbol = "src/webview/diagram/path-strip"; }
    }
    allocation a_e_6c000w0ame0w_a74eae18 {
        @Allocation { source = "e_6c000w0ame0w"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_6dtdf5qqyjzz_8dbbd078 {
        @Allocation { source = "e_6dtdf5qqyjzz"; target = "e_968yj2xqtjdz"; targetPath = "src/extension.ts"; targetSymbol = "src/extension#activate"; }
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
    allocation a_e_6hsf82e6dvga_98caba0a {
        @Allocation { source = "e_6hsf82e6dvga"; target = "e_e8b9arz0yabj"; targetPath = "src/requirements/artifact-server.ts"; targetSymbol = "src/requirements/artifact-server"; }
    }
    allocation a_e_6hty9trtggv4_ded58fc8 {
        @Allocation { source = "e_6hty9trtggv4"; target = "e_taadtby0sx1k"; targetPath = "src/webview/diagram/layout-size.ts"; targetSymbol = "src/webview/diagram/layout-size"; }
    }
    allocation a_e_6jkdnctwsd6v_36f5a8f1 {
        @Allocation { source = "e_6jkdnctwsd6v"; target = "e_2y74p93mm3j5"; targetPath = "crates/sysml-cli/src/apply_cmd.rs"; targetSymbol = "crates::sysml-cli::apply_cmd"; }
    }
    allocation a_e_6jv8rdpanctw_acf5c1da {
        @Allocation { source = "e_6jv8rdpanctw"; target = "e_b303hkc082g8"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::write_lock"; }
    }
    allocation a_e_6jv8rdpanctw_dd2705da {
        @Allocation { source = "e_6jv8rdpanctw"; target = "e_jqq78weksmja"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::lock_from_resolution"; }
    }
    allocation a_e_6k31g4bznxkp_cf1b6cb4 {
        @Allocation { source = "e_6k31g4bznxkp"; target = "e_724s1pt9h4wy"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit::plan_json"; }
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
    allocation a_e_6mywhjrpkbq7_f8176614 {
        @Allocation { source = "e_6mywhjrpkbq7"; target = "e_z01m52ja6e35"; targetPath = "src/webview/diagram/label-on-line.ts"; targetSymbol = "src/webview/diagram/label-on-line"; }
    }
    allocation a_e_6p3v4nrnvx06_29d1a6ae {
        @Allocation { source = "e_6p3v4nrnvx06"; target = "e_dw093bgkp3xb"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::save_sidecar"; }
    }
    allocation a_e_6p3v4nrnvx06_a940342b {
        @Allocation { source = "e_6p3v4nrnvx06"; target = "e_fxxwjaj59psf"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::load"; }
    }
    allocation a_e_6p3v4nrnvx06_6974fa14 {
        @Allocation { source = "e_6p3v4nrnvx06"; target = "e_nknmwt1qyxhc"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::load_with"; }
    }
    allocation a_e_6pbyd1dqjj4r_635d2360 {
        @Allocation { source = "e_6pbyd1dqjj4r"; target = "e_ewb7795pghvv"; targetPath = "src/dodaf/workspace-files.ts"; targetSymbol = "src/dodaf/workspace-files"; }
    }
    allocation a_e_6qqqxg0kda1z_36cc9660 {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_6qqqxg0kda1z_08d39486 {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_6qqqxg0kda1z_a5c732b0 {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_6qqqxg0kda1z_b0ebeabe {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_6qqqxg0kda1z_f5717984 {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_6qqqxg0kda1z_95a615c6 {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_6qqqxg0kda1z_2988658b {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_kf1v4ta82d5a"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg#buildSvg"; }
    }
    allocation a_e_6qqqxg0kda1z_efccd65f {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_6qqqxg0kda1z_b50c02bc {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_sjdpj634wt9n"; targetPath = "src/model-service/undo.ts"; targetSymbol = "src/model-service/undo#planUndo"; }
    }
    allocation a_e_6qqqxg0kda1z_9a167860 {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_6qqqxg0kda1z_9031b374 {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_6qqqxg0kda1z_4b4a6d3d {
        @Allocation { source = "e_6qqqxg0kda1z"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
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
    allocation a_e_6v7cmf3cc142_642870e0 {
        @Allocation { source = "e_6v7cmf3cc142"; target = "e_eef9hd0301xr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
    allocation a_e_6v7cmf3cc142_abfd2da7 {
        @Allocation { source = "e_6v7cmf3cc142"; target = "e_wn1vzgy7zzhp"; targetPath = "src/command-events.ts"; targetSymbol = "src/command-events#registerCommand"; }
    }
    allocation a_e_6wqf9pp04ktd_afa47e79 {
        @Allocation { source = "e_6wqf9pp04ktd"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_6x6qzeydk3ny_b5f48eb7 {
        @Allocation { source = "e_6x6qzeydk3ny"; targetGlob = "src/webview/viewer/{data,load,levels,router}.ts"; }
    }
    allocation a_e_6y25f3ddtarx_c179b56a {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_6y25f3ddtarx_9737eae3 {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_0tmqygxcd559"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction#planMove"; }
    }
    allocation a_e_6y25f3ddtarx_507a2a8a {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_4208jk0xvnxw"; targetPath = "src/diagram/intent-check.ts"; targetSymbol = "src/diagram/intent-check"; }
    }
    allocation a_e_6y25f3ddtarx_08d39486 {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_6y25f3ddtarx_22afc730 {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_cw6p5mqp5pq3"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction#rubberBand"; }
    }
    allocation a_e_6y25f3ddtarx_96f91850 {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_eke31gbqcbtt"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction"; }
    }
    allocation a_e_6y25f3ddtarx_65dd3428 {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_ev0j9szr36qj"; targetPath = "src/webview/diagram/scene.ts"; targetSymbol = "src/webview/diagram/scene"; }
    }
    allocation a_e_6y25f3ddtarx_b0ebeabe {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_6y25f3ddtarx_95a615c6 {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_6y25f3ddtarx_450237bc {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_jqd5bs9svfa2"; targetPath = "src/diagram/edits.ts"; targetSymbol = "src/diagram/edits"; }
    }
    allocation a_e_6y25f3ddtarx_2988658b {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_kf1v4ta82d5a"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg#buildSvg"; }
    }
    allocation a_e_6y25f3ddtarx_9a167860 {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_6y25f3ddtarx_4b4a6d3d {
        @Allocation { source = "e_6y25f3ddtarx"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
    }
    allocation a_e_6yr0a7t96hkb_d0938b61 {
        @Allocation { source = "e_6yr0a7t96hkb"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_6yr0a7t96hkb_5386177e {
        @Allocation { source = "e_6yr0a7t96hkb"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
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
    allocation a_e_71j37r628626_5bf660cb {
        @Allocation { source = "e_71j37r628626"; targetGlob = "crates/sysml-core/src/format/**"; }
    }
    allocation a_e_71j37r628626_7da495e0 {
        @Allocation { source = "e_71j37r628626"; target = "e_51he6b7k019p"; targetPath = "src/client/format-commands.ts"; targetSymbol = "src/client/format-commands"; }
    }
    allocation a_e_71j37r628626_45154928 {
        @Allocation { source = "e_71j37r628626"; target = "e_f2aqfft8qphs"; targetPath = "src/client/format-host.ts"; targetSymbol = "src/client/format-host"; }
    }
    allocation a_e_71j37r628626_afa47e79 {
        @Allocation { source = "e_71j37r628626"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_71j37r628626_4301f2b0 {
        @Allocation { source = "e_71j37r628626"; target = "e_nvzy0ze28w4y"; targetPath = "crates/sysml-core/src/format/mod.rs"; targetSymbol = "crates::sysml-core::format"; }
    }
    allocation a_e_71kkbmdmhz4w_39515016 {
        @Allocation { source = "e_71kkbmdmhz4w"; target = "e_9jd9nkqb29r0"; targetPath = "crates/sysml-core/src/edit/kinds.rs"; targetSymbol = "crates::sysml-core::edit::kinds"; }
    }
    allocation a_e_71qff5n5sa46_95a615c6 {
        @Allocation { source = "e_71qff5n5sa46"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_72nwtvh24554_55a9926a {
        @Allocation { source = "e_72nwtvh24554"; target = "e_xxwacdjaas8v"; targetPath = "crates/sysml-core/src/tools/planning_values.rs"; targetSymbol = "crates::sysml-core::tools::planning_values"; }
    }
    allocation a_e_73rw3mt7gcr0_c49636c9 {
        @Allocation { source = "e_73rw3mt7gcr0"; target = "e_hftn95r5mbd9"; targetPath = "crates/sysml-cli/src/check_cmd.rs"; targetSymbol = "crates::sysml-cli::check_cmd"; }
    }
    allocation a_e_73rw3mt7gcr0_ede49c6b {
        @Allocation { source = "e_73rw3mt7gcr0"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_73rw3mt7gcr0_af943e4b {
        @Allocation { source = "e_73rw3mt7gcr0"; target = "e_qncgn04f5rq7"; targetPath = "architecture/tools/plan.py"; targetSymbol = "architecture/tools/plan.py"; }
    }
    allocation a_e_749vaj9zscn6_81627248 {
        @Allocation { source = "e_749vaj9zscn6"; target = "e_npv5dk7b0r9j"; targetPath = "src/shared/edit/types.ts"; targetSymbol = "src/shared/edit/types"; }
    }
    allocation a_e_749vaj9zscn6_0dcdf246 {
        @Allocation { source = "e_749vaj9zscn6"; target = "e_wp32c53nzd4t"; targetPath = "src/shared/edit/hash.ts"; targetSymbol = "src/shared/edit/hash"; }
    }
    allocation a_e_77xcr608y055_d0938b61 {
        @Allocation { source = "e_77xcr608y055"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_77xcr608y055_8519119c {
        @Allocation { source = "e_77xcr608y055"; target = "e_8xmz144bgtnb"; targetPath = "src/requirements/controller.ts"; targetSymbol = "src/requirements/controller"; }
    }
    allocation a_e_77xcr608y055_1d99d08e {
        @Allocation { source = "e_77xcr608y055"; target = "e_9g0zkgvzm33e"; targetPath = "crates/sysml-core/src/edit/connect.rs"; targetSymbol = "crates::sysml-core::edit::connect"; }
    }
    allocation a_e_77xcr608y055_831a0b40 {
        @Allocation { source = "e_77xcr608y055"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_77xcr608y055_a5c732b0 {
        @Allocation { source = "e_77xcr608y055"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_77xcr608y055_f5717984 {
        @Allocation { source = "e_77xcr608y055"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_77xcr608y055_5386177e {
        @Allocation { source = "e_77xcr608y055"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
    }
    allocation a_e_77xcr608y055_2da7f75d {
        @Allocation { source = "e_77xcr608y055"; target = "e_t6fsqn11e3q3"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements::plan_derivation"; }
    }
    allocation a_e_77xcr608y055_c88e4680 {
        @Allocation { source = "e_77xcr608y055"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_77xcr608y055_f6c7a62d {
        @Allocation { source = "e_77xcr608y055"; target = "e_xnx69wr8tpd2"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements::plan_verify"; }
    }
    allocation a_e_77xcr608y055_39d27eca {
        @Allocation { source = "e_77xcr608y055"; target = "e_zkcq463w0bq7"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements::plan_remove_satisfy"; }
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
    allocation a_e_7dcryx4w1xga_fc795518 {
        @Allocation { source = "e_7dcryx4w1xga"; target = "e_5j0qd2cczw6w"; targetPath = "crates/sysml-core/src/edit/diagrams.rs"; targetSymbol = "crates::sysml-core::edit::diagrams::items_for"; }
    }
    allocation a_e_7dcryx4w1xga_04de6b6c {
        @Allocation { source = "e_7dcryx4w1xga"; target = "e_zdfdpmv6agz8"; targetPath = "crates/sysml-core/src/edit/diagrams.rs"; targetSymbol = "crates::sysml-core::edit::diagrams::update_diagrams"; }
    }
    allocation a_e_7f6t3fmbs10s_49698000 {
        @Allocation { source = "e_7f6t3fmbs10s"; target = "e_trbb5aqn663a"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service::compose"; }
    }
    allocation a_e_7f6t3fmbs10s_fa233a92 {
        @Allocation { source = "e_7f6t3fmbs10s"; target = "e_wxqre5tyw8de"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service::planned"; }
    }
    allocation a_e_7hhx71wpkvar_5120e1d0 {
        @Allocation { source = "e_7hhx71wpkvar"; targetGlob = "crates/sysml-physical/src/{alloc,allocate}.rs"; }
    }
    allocation a_e_7jrw15m7r5mp_7b3dd0ce {
        @Allocation { source = "e_7jrw15m7r5mp"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_7jrw15m7r5mp_b481ac2c {
        @Allocation { source = "e_7jrw15m7r5mp"; target = "e_c4etrhbczhfa"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model#parseSearchQuery"; }
    }
    allocation a_e_7qj7jes0pzaa_cb82329a {
        @Allocation { source = "e_7qj7jes0pzaa"; target = "e_e6g5zxaxjzsf"; targetPath = "crates/sysml-core/src/tools/dodaf_tables.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_tables"; }
    }
    allocation a_e_7qj7jes0pzaa_e9bd6dc3 {
        @Allocation { source = "e_7qj7jes0pzaa"; target = "e_sep0970m9x0w"; targetPath = "crates/sysml-core/src/tools/dodaf_gen.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_gen::generate"; }
    }
    allocation a_e_7ryda5y6tnxe_1a1c42ed {
        @Allocation { source = "e_7ryda5y6tnxe"; target = "e_d1dnjd90nsa6"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#openInside"; }
    }
    allocation a_e_7ryda5y6tnxe_5aa57efa {
        @Allocation { source = "e_7ryda5y6tnxe"; target = "e_sj9cebcpjqrr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#goUp"; }
    }
    allocation a_e_7sp4q8jensn5_67ecd42c {
        @Allocation { source = "e_7sp4q8jensn5"; target = "e_e3dqek911tce"; targetPath = "crates/sysml-core/src/tools/requirements_model.rs"; targetSymbol = "crates::sysml-core::tools::requirements_model::export_markdown"; }
    }
    allocation a_e_7sp4q8jensn5_37007365 {
        @Allocation { source = "e_7sp4q8jensn5"; target = "e_kgr20r6pvkj6"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools::export_requirements"; }
    }
    allocation a_e_7spwapcxanxf_7916ac38 {
        @Allocation { source = "e_7spwapcxanxf"; target = "e_3xzjtazas9rd"; targetPath = "src/webview/viewer/data.ts"; targetSymbol = "src/webview/viewer/data"; }
    }
    allocation a_e_7swc4wqq9gaq_9737eae3 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_0tmqygxcd559"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction#planMove"; }
    }
    allocation a_e_7swc4wqq9gaq_a44ba368 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_3vbdys421kjm"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_7swc4wqq9gaq_4b2e1dc0 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_9rjmvsdbjn8w"; targetPath = "src/webview/shared/highlight.ts"; targetSymbol = "src/webview/shared/highlight"; }
    }
    allocation a_e_7swc4wqq9gaq_22afc730 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_cw6p5mqp5pq3"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction#rubberBand"; }
    }
    allocation a_e_7swc4wqq9gaq_203a4f55 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_dbakc8r1d3g5"; targetPath = "src/agent-tools/ui-support.ts"; targetSymbol = "src/agent-tools/ui-support#gateFor"; }
    }
    allocation a_e_7swc4wqq9gaq_642870e0 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_eef9hd0301xr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
    allocation a_e_7swc4wqq9gaq_96f91850 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_eke31gbqcbtt"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction"; }
    }
    allocation a_e_7swc4wqq9gaq_65dd3428 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_ev0j9szr36qj"; targetPath = "src/webview/diagram/scene.ts"; targetSymbol = "src/webview/diagram/scene"; }
    }
    allocation a_e_7swc4wqq9gaq_95a615c6 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_7swc4wqq9gaq_7d566b92 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_rcbqn2ecm2tt"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools#gateReason"; }
    }
    allocation a_e_7swc4wqq9gaq_abfd2da7 {
        @Allocation { source = "e_7swc4wqq9gaq"; target = "e_wn1vzgy7zzhp"; targetPath = "src/command-events.ts"; targetSymbol = "src/command-events#registerCommand"; }
    }
    allocation a_e_7w96g3mgfvmd_14b6b1b8 {
        @Allocation { source = "e_7w96g3mgfvmd"; target = "e_k1bss7m4a9a3"; targetPath = "src/requirements/markdown.ts"; targetSymbol = "src/requirements/markdown"; }
    }
    allocation a_e_7y48jrt2wdw6_96220ac2 {
        @Allocation { source = "e_7y48jrt2wdw6"; target = "e_srm347bm66r6"; targetPath = "src/webview/viewer/outline.ts"; targetSymbol = "src/webview/viewer/outline"; }
    }
    allocation a_e_7ymfa2z8p34h_54a1c11d {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_1a9af3tfvvfp"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_stdio"; }
    }
    allocation a_e_7ymfa2z8p34h_449d54ef {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_7ymfa2z8p34h_7b3dd0ce {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_7ymfa2z8p34h_112d1e6b {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_3bdhdw10mkmy"; targetPath = "crates/sysml-core/src/pipeline.rs"; targetSymbol = "crates::sysml-core::pipeline::load_files"; }
    }
    allocation a_e_7ymfa2z8p34h_3b2ab548 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_3bpygnrwd2mw"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_with"; }
    }
    allocation a_e_7ymfa2z8p34h_6a856469 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_7ymfa2z8p34h_3483ad36 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_cwrjc61919v7"; targetPath = "src/client/documents-index.ts"; targetSymbol = "src/client/documents-index"; }
    }
    allocation a_e_7ymfa2z8p34h_c9d31f1a {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_kxyvzmk53f91"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::documents_without"; }
    }
    allocation a_e_7ymfa2z8p34h_83841e91 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_m1606csjprba"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::documents"; }
    }
    allocation a_e_7ymfa2z8p34h_beed462a {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_m34rjpykcx47"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model#childNodes"; }
    }
    allocation a_e_7ymfa2z8p34h_83c058c2 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_7ymfa2z8p34h_45ee5cce {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_qhtv9re97xar"; targetPath = "src/tree/options.ts"; targetSymbol = "src/tree/options"; }
    }
    allocation a_e_7ymfa2z8p34h_d0f8df4e {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_r16ydgtvh5se"; targetPath = "src/tree/project-roots.ts"; targetSymbol = "src/tree/project-roots#treeRoots"; }
    }
    allocation a_e_7ymfa2z8p34h_1b7790db {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_7ymfa2z8p34h_ed1dd434 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_wkgtg5ej9key"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
    }
    allocation a_e_7ymfa2z8p34h_61b790a0 {
        @Allocation { source = "e_7ymfa2z8p34h"; target = "e_z2g6swchent6"; targetPath = "src/tree/related.ts"; targetSymbol = "src/tree/related"; }
    }
    allocation a_e_7yvdcmwcds1p_ede49c6b {
        @Allocation { source = "e_7yvdcmwcds1p"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_7zqt3hxvgbvf_95a615c6 {
        @Allocation { source = "e_7zqt3hxvgbvf"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_81dfzak3t844_6a053320 {
        @Allocation { source = "e_81dfzak3t844"; target = "e_e1kdth1psybq"; targetPath = "src/webview/diagram/tools.ts"; targetSymbol = "src/webview/diagram/tools"; }
    }
    allocation a_e_81dfzak3t844_be0e00ca {
        @Allocation { source = "e_81dfzak3t844"; target = "e_xnb3mpmmzr3m"; targetPath = "src/webview/diagram/relations.ts"; targetSymbol = "src/webview/diagram/relations#renderRelations"; }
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
    allocation a_e_89a8z2240w7n_f76a2cee {
        @Allocation { source = "e_89a8z2240w7n"; target = "e_1v8jg8721rf2"; targetPath = "crates/sysml-core/src/diagram/migrate.rs"; targetSymbol = "crates::sysml-core::diagram::migrate::downgrade_file"; }
    }
    allocation a_e_89a8z2240w7n_b6b2d138 {
        @Allocation { source = "e_89a8z2240w7n"; target = "e_4hqq6gqfpdh7"; targetPath = "crates/sysml-core/src/diagram/migrate.rs"; targetSymbol = "crates::sysml-core::diagram::migrate::upgrade"; }
    }
    allocation a_e_89a8z2240w7n_70ee6704 {
        @Allocation { source = "e_89a8z2240w7n"; target = "e_ae5f6myfd6vy"; targetPath = "crates/sysml-core/src/diagram/migrate.rs"; targetSymbol = "crates::sysml-core::diagram::migrate::migrate_file"; }
    }
    allocation a_e_8ec87cq4ay2j_bf2590cc {
        @Allocation { source = "e_8ec87cq4ay2j"; target = "e_ctvbxdg5jah1"; targetPath = "src/webview/requirements/matrix-view.ts"; targetSymbol = "src/webview/requirements/matrix-view"; }
    }
    allocation a_e_8f67gfhjq2hn_eeeeec74 {
        @Allocation { source = "e_8f67gfhjq2hn"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_8f67gfhjq2hn_ebb6e748 {
        @Allocation { source = "e_8f67gfhjq2hn"; target = "e_jtpaw5yks7cn"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools#layoutVerdict"; }
    }
    allocation a_e_8fvp9rxjmm3p_27255b72 {
        @Allocation { source = "e_8fvp9rxjmm3p"; target = "e_cd19vcsb4q59"; targetPath = "crates/sysml-core/src/tools/mod.rs"; targetSymbol = "crates::sysml-core::tools"; }
    }
    allocation a_e_8hppgcnawrk4_7d3fcfbc {
        @Allocation { source = "e_8hppgcnawrk4"; target = "e_v5w8484hbsqs"; targetPath = "src/requirements/intent-guard.ts"; targetSymbol = "src/requirements/intent-guard"; }
    }
    allocation a_e_8jfdw4fz7yqy_6229f5ba {
        @Allocation { source = "e_8jfdw4fz7yqy"; target = "e_1s36pr0ah8df"; targetPath = "crates/sysml-core/src/diagram/groups.rs"; targetSymbol = "crates::sysml-core::diagram::groups::problems"; }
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
    allocation a_e_8pxa8n5zjf52_d8869908 {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_4gnph3kw56c4"; targetPath = "src/requirements/commands.ts"; targetSymbol = "src/requirements/commands"; }
    }
    allocation a_e_8pxa8n5zjf52_bf2590cc {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_ctvbxdg5jah1"; targetPath = "src/webview/requirements/matrix-view.ts"; targetSymbol = "src/webview/requirements/matrix-view"; }
    }
    allocation a_e_8pxa8n5zjf52_831a0b40 {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_8pxa8n5zjf52_fbb7fab4 {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_fn7qdq3zw0q3"; targetPath = "src/requirements/matrix-attributes.ts"; targetSymbol = "src/requirements/matrix-attributes"; }
    }
    allocation a_e_8pxa8n5zjf52_c0f62030 {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_gfn87jdsbk2y"; targetPath = "src/requirements/matrix.ts"; targetSymbol = "src/requirements/matrix"; }
    }
    allocation a_e_8pxa8n5zjf52_3b77e104 {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_xczm4kw3kdw5"; targetPath = "src/requirements/relations.ts"; targetSymbol = "src/requirements/relations"; }
    }
    allocation a_e_8pxa8n5zjf52_c88e4680 {
        @Allocation { source = "e_8pxa8n5zjf52"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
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
    allocation a_e_9f5mhpftpgmw_bb1e245e {
        @Allocation { source = "e_9f5mhpftpgmw"; target = "e_38bytakmvp51"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::scan"; }
    }
    allocation a_e_9f5mhpftpgmw_5864d34c {
        @Allocation { source = "e_9f5mhpftpgmw"; target = "e_mscymjh7ehzq"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::find"; }
    }
    allocation a_e_9f5mhpftpgmw_f2da6fb2 {
        @Allocation { source = "e_9f5mhpftpgmw"; target = "e_tvsxf5tst4jx"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::elsewhere_note"; }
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
    allocation a_e_9pmf10dj49as_948e1892 {
        @Allocation { source = "e_9pmf10dj49as"; target = "e_2991dxc2ntvn"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_set_transition"; }
    }
    allocation a_e_9pmf10dj49as_8c0c9857 {
        @Allocation { source = "e_9pmf10dj49as"; target = "e_pep76js4pyad"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_add_transition"; }
    }
    allocation a_e_9qj51dzvrwmy_89a4038f {
        @Allocation { source = "e_9qj51dzvrwmy"; targetGlob = "crates/sysml-ls/src/{socket,winpipe}.rs"; }
    }
    allocation a_e_9qj51dzvrwmy_54a1c11d {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_1a9af3tfvvfp"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_stdio"; }
    }
    allocation a_e_9qj51dzvrwmy_3b2ab548 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_3bpygnrwd2mw"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_with"; }
    }
    allocation a_e_9qj51dzvrwmy_54710faf {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_9qj51dzvrwmy_8cc5a3f8 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_d88aggg79gbe"; targetPath = "src/client/restart-policy.ts"; targetSymbol = "src/client/restart-policy"; }
    }
    allocation a_e_9qj51dzvrwmy_148da5a8 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_kk86cw92bzgh"; targetPath = "src/client/supervisor.ts"; targetSymbol = "src/client/supervisor"; }
    }
    allocation a_e_9qj51dzvrwmy_83c058c2 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_9qj51dzvrwmy_9e34e246 {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_rakjf71q7css"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::write_record"; }
    }
    allocation a_e_9qj51dzvrwmy_1b7790db {
        @Allocation { source = "e_9qj51dzvrwmy"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_9t9xwer85040_449d54ef {
        @Allocation { source = "e_9t9xwer85040"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_9tz1m54eph5q_7ad0106b {
        @Allocation { source = "e_9tz1m54eph5q"; target = "e_kwqwcznh73fe"; targetPath = "src/dodaf/generate.ts"; targetSymbol = "src/dodaf/generate#generateDocument"; }
    }
    allocation a_e_9xw2p82x9k7q_9f266fea {
        @Allocation { source = "e_9xw2p82x9k7q"; target = "e_7pns7yxpkd66"; targetPath = "crates/sysml-core/src/tools/dodaf_checks.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_checks::declared_empty"; }
    }
    allocation a_e_9xw2p82x9k7q_5ce80bd4 {
        @Allocation { source = "e_9xw2p82x9k7q"; target = "e_dkdc7y24stpf"; targetPath = "crates/sysml-core/src/tools/dodaf_checks.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_checks::weak_flow_gap"; }
    }
    allocation a_e_9xw2p82x9k7q_0ede02d4 {
        @Allocation { source = "e_9xw2p82x9k7q"; target = "e_qbqyge8qc3pt"; targetPath = "crates/sysml-core/src/tools/dodaf_checks.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_checks::measurable_gap"; }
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
    allocation a_e_a6eva9z59978_45cfedb9 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_10gzpxqk01tf"; targetPath = "crates/sysml-core/src/tools/requirements_model.rs"; targetSymbol = "crates::sysml-core::tools::requirements_model::document_markdown"; }
    }
    allocation a_e_a6eva9z59978_e3a94e0c {
        @Allocation { source = "e_a6eva9z59978"; target = "e_5w2tkg68hdtn"; targetPath = "src/requirements/document-markdown.ts"; targetSymbol = "src/requirements/document-markdown"; }
    }
    allocation a_e_a6eva9z59978_831a0b40 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_a6eva9z59978_83c058c2 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_a6eva9z59978_7d3fcfbc {
        @Allocation { source = "e_a6eva9z59978"; target = "e_v5w8484hbsqs"; targetPath = "src/requirements/intent-guard.ts"; targetSymbol = "src/requirements/intent-guard"; }
    }
    allocation a_e_a6eva9z59978_c88e4680 {
        @Allocation { source = "e_a6eva9z59978"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_a6eva9z59978_ac3b923a {
        @Allocation { source = "e_a6eva9z59978"; target = "e_zcsv7wy83kpm"; targetPath = "crates/sysml-core/src/tools/requirements_tools.rs"; targetSymbol = "crates::sysml-core::tools::requirements_tools"; }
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
    allocation a_e_abdgvw11347s_0cad20bf {
        @Allocation { source = "e_abdgvw11347s"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_abdgvw11347s_39cbc375 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_abdgvw11347s_acf5c1da {
        @Allocation { source = "e_abdgvw11347s"; target = "e_b303hkc082g8"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::write_lock"; }
    }
    allocation a_e_abdgvw11347s_1422aa33 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_ftajswzx90q3"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::check_lock"; }
    }
    allocation a_e_abdgvw11347s_aa6cd12f {
        @Allocation { source = "e_abdgvw11347s"; target = "e_htszsgz64kjb"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver::resolve_dependencies"; }
    }
    allocation a_e_abdgvw11347s_dd2705da {
        @Allocation { source = "e_abdgvw11347s"; target = "e_jqq78weksmja"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::lock_from_resolution"; }
    }
    allocation a_e_abdgvw11347s_ae7d4e2c {
        @Allocation { source = "e_abdgvw11347s"; target = "e_mdesjn9rnwpp"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest::parse_manifest"; }
    }
    allocation a_e_abdgvw11347s_0f254e90 {
        @Allocation { source = "e_abdgvw11347s"; target = "e_rserw104w5cv"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::lock"; }
    }
    allocation a_e_abdgvw11347s_45dae33d {
        @Allocation { source = "e_abdgvw11347s"; target = "e_rv8x097m4bza"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::read_lock"; }
    }
    allocation a_e_ad3cedsfd9gw_65abfd6d {
        @Allocation { source = "e_ad3cedsfd9gw"; targetGlob = "src/webview/diagram/{view-input,reveal}.ts"; }
    }
    allocation a_e_ae6yzpt6dpxs_8519119c {
        @Allocation { source = "e_ae6yzpt6dpxs"; target = "e_8xmz144bgtnb"; targetPath = "src/requirements/controller.ts"; targetSymbol = "src/requirements/controller"; }
    }
    allocation a_e_ae6yzpt6dpxs_962ad4ac {
        @Allocation { source = "e_ae6yzpt6dpxs"; target = "e_ax8kq8e8r8k3"; targetPath = "src/requirements/artifact-path.ts"; targetSymbol = "src/requirements/artifact-path#resolveArtifactPath"; }
    }
    allocation a_e_ae6yzpt6dpxs_831a0b40 {
        @Allocation { source = "e_ae6yzpt6dpxs"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_ae6yzpt6dpxs_98caba0a {
        @Allocation { source = "e_ae6yzpt6dpxs"; target = "e_e8b9arz0yabj"; targetPath = "src/requirements/artifact-server.ts"; targetSymbol = "src/requirements/artifact-server"; }
    }
    allocation a_e_ae6yzpt6dpxs_c88e4680 {
        @Allocation { source = "e_ae6yzpt6dpxs"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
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
    allocation a_e_afm8qvjcdkrb_4197b84d {
        @Allocation { source = "e_afm8qvjcdkrb"; targetGlob = "src/agent-tools/{index,schema}.ts"; }
    }
    allocation a_e_afm8qvjcdkrb_927ec3ec {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_afm8qvjcdkrb_95f2e2b0 {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_afm8qvjcdkrb_eeeeec74 {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_afm8qvjcdkrb_07882110 {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_pj9wh3j78209"; targetPath = "src/agent-tools/editor-surfaces.ts"; targetSymbol = "src/agent-tools/editor-surfaces"; }
    }
    allocation a_e_afm8qvjcdkrb_d2b1e408 {
        @Allocation { source = "e_afm8qvjcdkrb"; target = "e_xfyb956gyjms"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server"; }
    }
    allocation a_e_afxajwe9tv9e_8c2605a6 {
        @Allocation { source = "e_afxajwe9tv9e"; target = "e_mxf1ymsy5t3c"; targetPath = "crates/sysml-core/src/edit/repair.rs"; targetSymbol = "crates::sysml-core::edit::repair"; }
    }
    allocation a_e_agjt7qjn7p7c_db9ff93a {
        @Allocation { source = "e_agjt7qjn7p7c"; target = "e_74zv2tp4hcvz"; targetPath = "crates/sysml-cli/src/extension_init.rs"; targetSymbol = "crates::sysml-cli::extension_init::run_extension"; }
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
    allocation a_e_ashhw6j40367_607b1027 {
        @Allocation { source = "e_ashhw6j40367"; target = "e_r2smc475em3k"; targetPath = "src/client/project-options.ts"; targetSymbol = "src/client/project-options#layoutNotice"; }
    }
    allocation a_e_ashhw6j40367_1b7790db {
        @Allocation { source = "e_ashhw6j40367"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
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
    allocation a_e_azwbyyzsemzb_22848858 {
        @Allocation { source = "e_azwbyyzsemzb"; target = "e_ns0vjqdzazq4"; targetPath = "src/webview/diagram/line-overlap.ts"; targetSymbol = "src/webview/diagram/line-overlap"; }
    }
    allocation a_e_b0xmz72w5ery_d04c283b {
        @Allocation { source = "e_b0xmz72w5ery"; target = "e_zj8zgazeqhrh"; targetPath = "src/extension.ts"; targetSymbol = "src/extension#deactivate"; }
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
    allocation a_e_b5a7d98ef4dv_27fe84aa {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_aqthcx47jj6f"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::apply_ops_once"; }
    }
    allocation a_e_b5a7d98ef4dv_27255b72 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_cd19vcsb4q59"; targetPath = "crates/sysml-core/src/tools/mod.rs"; targetSymbol = "crates::sysml-core::tools"; }
    }
    allocation a_e_b5a7d98ef4dv_212b0375 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_jyw2mc7w83by"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::unsaved_once"; }
    }
    allocation a_e_b5a7d98ef4dv_34c565ec {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_kkc69xtcdwn7"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename::check_resolution_preserved"; }
    }
    allocation a_e_b5a7d98ef4dv_83c058c2 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_b5a7d98ef4dv_6fba8cb1 {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_s13tdzp2hkfm"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::call_once"; }
    }
    allocation a_e_b5a7d98ef4dv_08f022fe {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_s265fyqaxb59"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename::plan_rename"; }
    }
    allocation a_e_b5a7d98ef4dv_475dcb4e {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_wqxghn8aqttv"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::serve"; }
    }
    allocation a_e_b5a7d98ef4dv_108b84fd {
        @Allocation { source = "e_b5a7d98ef4dv"; target = "e_xsnbq1d6qx8c"; targetPath = "crates/sysml-ls/src/hub.rs"; targetSymbol = "crates::sysml-ls::hub"; }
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
    allocation a_e_bhd4n526qpmp_84d364bd {
        @Allocation { source = "e_bhd4n526qpmp"; target = "e_5kqxa09bhgsv"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model::lanes_of"; }
    }
    allocation a_e_bhd4n526qpmp_83aabd1c {
        @Allocation { source = "e_bhd4n526qpmp"; target = "e_5qajxcdr8xyj"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model::relation_of"; }
    }
    allocation a_e_bhd4n526qpmp_6c6b7e47 {
        @Allocation { source = "e_bhd4n526qpmp"; target = "e_eahs4yapbq2t"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model::create_diagram_with"; }
    }
    allocation a_e_bhd4n526qpmp_57019d4c {
        @Allocation { source = "e_bhd4n526qpmp"; target = "e_rsg47tse7khb"; targetPath = "crates/sysml-core/src/tools/diagram_model.rs"; targetSymbol = "crates::sysml-core::tools::diagram_model"; }
    }
    allocation a_e_bkqzrjv0ga7p_088e46d2 {
        @Allocation { source = "e_bkqzrjv0ga7p"; targetGlob = "src/diagram/{palette,authoring}.ts"; }
    }
    allocation a_e_bkrwn2aj3ysm_6733eefe {
        @Allocation { source = "e_bkrwn2aj3ysm"; target = "e_3bvt8pbkgwrj"; targetPath = "crates/sysml-core/src/diagram/groups.rs"; targetSymbol = "crates::sysml-core::diagram::groups::without_nodes_in"; }
    }
    allocation a_e_bkrwn2aj3ysm_38067e38 {
        @Allocation { source = "e_bkrwn2aj3ysm"; target = "e_gntzp5cgmckp"; targetPath = "crates/sysml-core/src/diagram/groups.rs"; targetSymbol = "crates::sysml-core::diagram::groups::without_nodes"; }
    }
    allocation a_e_bn2zeq2y42h3_7e2509f1 {
        @Allocation { source = "e_bn2zeq2y42h3"; targetGlob = "crates/sysml-core/src/edit/{requirements,requirement_parts}.rs"; }
    }
    allocation a_e_bqvjns9evjzt_ccf4d09f {
        @Allocation { source = "e_bqvjns9evjzt"; target = "e_5e24hg924vzq"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service::locate_edit"; }
    }
    allocation a_e_bqvjns9evjzt_69ba450e {
        @Allocation { source = "e_bqvjns9evjzt"; target = "e_75frd434q38h"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service::locate"; }
    }
    allocation a_e_bqvjns9evjzt_de2a1e5d {
        @Allocation { source = "e_bqvjns9evjzt"; target = "e_qqvv3z14ptnh"; targetPath = "crates/sysml-core/src/tools/service.rs"; targetSymbol = "crates::sysml-core::tools::service::inherited_refusal"; }
    }
    allocation a_e_bwccebvtj59a_927ec3ec {
        @Allocation { source = "e_bwccebvtj59a"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_bwhv06s7tsgv_449d54ef {
        @Allocation { source = "e_bwhv06s7tsgv"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_bwhv06s7tsgv_112d1e6b {
        @Allocation { source = "e_bwhv06s7tsgv"; target = "e_3bdhdw10mkmy"; targetPath = "crates/sysml-core/src/pipeline.rs"; targetSymbol = "crates::sysml-core::pipeline::load_files"; }
    }
    allocation a_e_bwhv06s7tsgv_6a856469 {
        @Allocation { source = "e_bwhv06s7tsgv"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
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
    allocation a_e_by0dnnf83rb4_8519119c {
        @Allocation { source = "e_by0dnnf83rb4"; target = "e_8xmz144bgtnb"; targetPath = "src/requirements/controller.ts"; targetSymbol = "src/requirements/controller"; }
    }
    allocation a_e_by0dnnf83rb4_962ad4ac {
        @Allocation { source = "e_by0dnnf83rb4"; target = "e_ax8kq8e8r8k3"; targetPath = "src/requirements/artifact-path.ts"; targetSymbol = "src/requirements/artifact-path#resolveArtifactPath"; }
    }
    allocation a_e_by0dnnf83rb4_831a0b40 {
        @Allocation { source = "e_by0dnnf83rb4"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_bygjs6ymn1ky_e4f73650 {
        @Allocation { source = "e_bygjs6ymn1ky"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_bzg26hrnnnzk_8f0ff586 {
        @Allocation { source = "e_bzg26hrnnnzk"; target = "e_7zmgevd6q00w"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::note_unsaved"; }
    }
    allocation a_e_bzg26hrnnnzk_624366c3 {
        @Allocation { source = "e_bzg26hrnnnzk"; target = "e_w0ds7n0j9d21"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::unsaved"; }
    }
    allocation a_e_c0vtm7wg2g0w_36f688bd {
        @Allocation { source = "e_c0vtm7wg2g0w"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_c12kgpw3jt7b_ef4bacef {
        @Allocation { source = "e_c12kgpw3jt7b"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_c18js3syghps_5bd646e6 {
        @Allocation { source = "e_c18js3syghps"; target = "e_1ce1zayd5gr9"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::import"; }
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
    allocation a_e_c4agwavpdagr_597cd0b9 {
        @Allocation { source = "e_c4agwavpdagr"; target = "e_mkp68gye6ggr"; targetPath = "crates/sysml-physical/src/init.rs"; targetSymbol = "crates::sysml-physical::init::table_text"; }
    }
    allocation a_e_c4agwavpdagr_ea336c0c {
        @Allocation { source = "e_c4agwavpdagr"; target = "e_z4b5nar4seag"; targetPath = "crates/sysml-physical/src/init.rs"; targetSymbol = "crates::sysml-physical::init::find"; }
    }
    allocation a_e_c4nd5beqchsy_36f688bd {
        @Allocation { source = "e_c4nd5beqchsy"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_c4xx2wrd6bh5_95a615c6 {
        @Allocation { source = "e_c4xx2wrd6bh5"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_c50mm9hsjhgr_a26d3eab {
        @Allocation { source = "e_c50mm9hsjhgr"; target = "e_84zkfsydscb1"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_add_message"; }
    }
    allocation a_e_c7acgpe23rm1_34c565ec {
        @Allocation { source = "e_c7acgpe23rm1"; target = "e_kkc69xtcdwn7"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename::check_resolution_preserved"; }
    }
    allocation a_e_c7acgpe23rm1_08f022fe {
        @Allocation { source = "e_c7acgpe23rm1"; target = "e_s265fyqaxb59"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename::plan_rename"; }
    }
    allocation a_e_c89371e9mps9_8519119c {
        @Allocation { source = "e_c89371e9mps9"; target = "e_8xmz144bgtnb"; targetPath = "src/requirements/controller.ts"; targetSymbol = "src/requirements/controller"; }
    }
    allocation a_e_c8w5ffdnf6n3_f5b6c5a4 {
        @Allocation { source = "e_c8w5ffdnf6n3"; target = "e_esfv9exthd17"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check::crossing_pairs"; }
    }
    allocation a_e_c8w5ffdnf6n3_0c9b2a42 {
        @Allocation { source = "e_c8w5ffdnf6n3"; target = "e_f6e95ctb4ccf"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check"; }
    }
    allocation a_e_c8w5ffdnf6n3_fea4f04b {
        @Allocation { source = "e_c8w5ffdnf6n3"; target = "e_q1yse363ng3d"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check::crossings_problem"; }
    }
    allocation a_e_c8w5ffdnf6n3_313b6483 {
        @Allocation { source = "e_c8w5ffdnf6n3"; target = "e_vvyavbvvd85n"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check::overlap_pairs"; }
    }
    allocation a_e_c9wvbkg2ecay_108b84fd {
        @Allocation { source = "e_c9wvbkg2ecay"; target = "e_xsnbq1d6qx8c"; targetPath = "crates/sysml-ls/src/hub.rs"; targetSymbol = "crates::sysml-ls::hub"; }
    }
    allocation a_e_cak8fqqb06z6_564fe29e {
        @Allocation { source = "e_cak8fqqb06z6"; target = "e_nwrdca0gmpcw"; targetPath = "crates/sysml-core/src/init.rs"; targetSymbol = "crates::sysml-core::init::write_files"; }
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
    allocation a_e_cphmxt8s3r3n_997f018a {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_3cegfnbtjj27"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_cphmxt8s3r3n_02d03a10 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_3hhrqzs5dv58"; targetPath = "src/diagram/lane-plan.ts"; targetSymbol = "src/diagram/lane-plan"; }
    }
    allocation a_e_cphmxt8s3r3n_08d39486 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_cphmxt8s3r3n_d0938b61 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_cphmxt8s3r3n_431e2186 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_afe610amvf95"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_delete_behavior"; }
    }
    allocation a_e_cphmxt8s3r3n_a5c732b0 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_cphmxt8s3r3n_55f19468 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_e55t4kt4jt2y"; targetPath = "src/webview/diagram/swimlanes.ts"; targetSymbol = "src/webview/diagram/swimlanes"; }
    }
    allocation a_e_cphmxt8s3r3n_1e647a05 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_h5e47kdfvg2h"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_reconnect"; }
    }
    allocation a_e_cphmxt8s3r3n_f5717984 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_cphmxt8s3r3n_95a615c6 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_cphmxt8s3r3n_efccd65f {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_cphmxt8s3r3n_5386177e {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
    }
    allocation a_e_cphmxt8s3r3n_b5f5fb43 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_v15cmg4zenpz"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_add_succession"; }
    }
    allocation a_e_cphmxt8s3r3n_9a167860 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_cphmxt8s3r3n_f9045db8 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_w53a24hgb21p"; targetPath = "src/webview/diagram/connect.ts"; targetSymbol = "src/webview/diagram/connect"; }
    }
    allocation a_e_cphmxt8s3r3n_9031b374 {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_cphmxt8s3r3n_4b4a6d3d {
        @Allocation { source = "e_cphmxt8s3r3n"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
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
    allocation a_e_d23bys8z4xk0_c3786acb {
        @Allocation { source = "e_d23bys8z4xk0"; targetGlob = "src/diagram/{session,edits,reconcile,style,visibility,groups,create,related,planned-change,resolve,source-mapper,relations,allocation-lines,lanes,inside,connections,shown-in}.ts"; }
    }
    allocation a_e_d2wddqtk6sr7_c49636c9 {
        @Allocation { source = "e_d2wddqtk6sr7"; target = "e_hftn95r5mbd9"; targetPath = "crates/sysml-cli/src/check_cmd.rs"; targetSymbol = "crates::sysml-cli::check_cmd"; }
    }
    allocation a_e_daat0ekpyvx4_c9d31f1a {
        @Allocation { source = "e_daat0ekpyvx4"; target = "e_kxyvzmk53f91"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::documents_without"; }
    }
    allocation a_e_daat0ekpyvx4_83841e91 {
        @Allocation { source = "e_daat0ekpyvx4"; target = "e_m1606csjprba"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::documents"; }
    }
    allocation a_e_dc935sx1pvc1_f5717984 {
        @Allocation { source = "e_dc935sx1pvc1"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_dcsrn7z9ygr2_9737eae3 {
        @Allocation { source = "e_dcsrn7z9ygr2"; target = "e_0tmqygxcd559"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction#planMove"; }
    }
    allocation a_e_dcsrn7z9ygr2_22afc730 {
        @Allocation { source = "e_dcsrn7z9ygr2"; target = "e_cw6p5mqp5pq3"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction#rubberBand"; }
    }
    allocation a_e_dcsrn7z9ygr2_96f91850 {
        @Allocation { source = "e_dcsrn7z9ygr2"; target = "e_eke31gbqcbtt"; targetPath = "src/webview/diagram/interaction.ts"; targetSymbol = "src/webview/diagram/interaction"; }
    }
    allocation a_e_dcsrn7z9ygr2_65dd3428 {
        @Allocation { source = "e_dcsrn7z9ygr2"; target = "e_ev0j9szr36qj"; targetPath = "src/webview/diagram/scene.ts"; targetSymbol = "src/webview/diagram/scene"; }
    }
    allocation a_e_dddb3wbtd4xe_ef4bacef {
        @Allocation { source = "e_dddb3wbtd4xe"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_de3zw8c7p55v_3abd84b2 {
        @Allocation { source = "e_de3zw8c7p55v"; target = "e_6d0j71pf7w5k"; targetPath = "crates/sysml-core/src/tools/read.rs"; targetSymbol = "crates::sysml-core::tools::read"; }
    }
    allocation a_e_dfxnb3s17k7x_69173d46 {
        @Allocation { source = "e_dfxnb3s17k7x"; target = "e_cg5yzc0y2z2y"; targetPath = "crates/sysml-core/src/edit/refscan.rs"; targetSymbol = "crates::sysml-core::edit::refscan::walk_references"; }
    }
    allocation a_e_dfxnb3s17k7x_4bb4d2f2 {
        @Allocation { source = "e_dfxnb3s17k7x"; target = "e_mcxdbamzjk9h"; targetPath = "crates/sysml-core/src/edit/refscan.rs"; targetSymbol = "crates::sysml-core::edit::refscan::scan_references"; }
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
    allocation a_e_dpckm21hrnk7_f5717984 {
        @Allocation { source = "e_dpckm21hrnk7"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_dpwp2jeen5fq_429714ea {
        @Allocation { source = "e_dpwp2jeen5fq"; target = "e_rs2y14dyzzw4"; targetPath = "crates/sysml-core/src/tools/dodaf_checks.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_checks"; }
    }
    allocation a_e_dpwp2jeen5fq_8dfdac08 {
        @Allocation { source = "e_dpwp2jeen5fq"; target = "e_wx98rcdn0sne"; targetPath = "crates/sysml-core/src/tools/dodaf_gen.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_gen"; }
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
    allocation a_e_dq3m3pbjv7zh_f5717984 {
        @Allocation { source = "e_dq3m3pbjv7zh"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_dq3m3pbjv7zh_b50c02bc {
        @Allocation { source = "e_dq3m3pbjv7zh"; target = "e_sjdpj634wt9n"; targetPath = "src/model-service/undo.ts"; targetSymbol = "src/model-service/undo#planUndo"; }
    }
    allocation a_e_dqw7hxd6kct2_0c8c979c {
        @Allocation { source = "e_dqw7hxd6kct2"; target = "e_8vq2hevxkcnm"; targetPath = "crates/sysml-core/src/tools/requirements_model.rs"; targetSymbol = "crates::sysml-core::tools::requirements_model::build_relations"; }
    }
    allocation a_e_dtd4dak1tejs_eb4ee1d9 {
        @Allocation { source = "e_dtd4dak1tejs"; target = "e_621ppe18m24n"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list::matches_pattern"; }
    }
    allocation a_e_dtd4dak1tejs_e3ede2b6 {
        @Allocation { source = "e_dtd4dak1tejs"; target = "e_qahvrj0yepd0"; targetPath = "crates/sysml-core/src/diagram_list.rs"; targetSymbol = "crates::sysml-core::diagram_list::closest"; }
    }
    allocation a_e_dw0c8g6w6cdn_0f254e90 {
        @Allocation { source = "e_dw0c8g6w6cdn"; target = "e_rserw104w5cv"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::lock"; }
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
    allocation a_e_e0qt8q7tc3xc_7e7731d3 {
        @Allocation { source = "e_e0qt8q7tc3xc"; target = "e_8xkwyghz4ghx"; targetPath = "crates/sysml-core/src/model/mod.rs"; targetSymbol = "crates::sysml-core::model::element_referenced_names"; }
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
    allocation a_e_e69rc8ftj7at_533cf89e {
        @Allocation { source = "e_e69rc8ftj7at"; target = "e_t77mty0qtr97"; targetPath = "crates/sysml-core/src/diagram/groups.rs"; targetSymbol = "crates::sysml-core::diagram::groups::join_group"; }
    }
    allocation a_e_e7jn8wsj209k_eb6a6774 {
        @Allocation { source = "e_e7jn8wsj209k"; targetGlob = "src/diagram/{write-file,write-uri}.ts"; }
    }
    allocation a_e_e7jn8wsj209k_10cf1b14 {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_6a3k19kk42a2"; targetPath = "src/shared/diagram-format.ts"; targetSymbol = "src/shared/diagram-format"; }
    }
    allocation a_e_e7jn8wsj209k_5defae56 {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_cc1a379pkn96"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session#noteExternalChange"; }
    }
    allocation a_e_e7jn8wsj209k_95a615c6 {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_e7jn8wsj209k_564e7354 {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_qvxyy074v29d"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session"; }
    }
    allocation a_e_e7jn8wsj209k_4faf90e4 {
        @Allocation { source = "e_e7jn8wsj209k"; target = "e_tdf58m3wahpm"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session#decideSave"; }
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
    allocation a_e_ec0yn8dr4wbf_79d87403 {
        @Allocation { source = "e_ec0yn8dr4wbf"; target = "e_nks7zvrjtxyt"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements::plan_add_section"; }
    }
    allocation a_e_ec0yn8dr4wbf_08dfdf02 {
        @Allocation { source = "e_ec0yn8dr4wbf"; target = "e_wy2dm40n78zv"; targetPath = "crates/sysml-core/src/edit/requirements.rs"; targetSymbol = "crates::sysml-core::edit::requirements::plan_add_paragraph"; }
    }
    allocation a_e_ec8qchtdmy8p_a74eae18 {
        @Allocation { source = "e_ec8qchtdmy8p"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_ecbp4w26jrhh_83c058c2 {
        @Allocation { source = "e_ecbp4w26jrhh"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_ed6jt7s0ghsk_bd2217df {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_ed6jt7s0ghsk_ea4d5c06 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_ac62dckkkvw2"; targetPath = "crates/sysml-core/src/edit/follow.rs"; targetSymbol = "crates::sysml-core::edit::follow"; }
    }
    allocation a_e_ed6jt7s0ghsk_b498d370 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_fbesrwx2mbkt"; targetPath = "src/client/rename-save.ts"; targetSymbol = "src/client/rename-save"; }
    }
    allocation a_e_ed6jt7s0ghsk_f1e6a419 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_ed6jt7s0ghsk_34c565ec {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_kkc69xtcdwn7"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename::check_resolution_preserved"; }
    }
    allocation a_e_ed6jt7s0ghsk_83c058c2 {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_ed6jt7s0ghsk_08f022fe {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_s265fyqaxb59"; targetPath = "crates/sysml-core/src/edit/rename.rs"; targetSymbol = "crates::sysml-core::edit::rename::plan_rename"; }
    }
    allocation a_e_ed6jt7s0ghsk_1b7790db {
        @Allocation { source = "e_ed6jt7s0ghsk"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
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
    allocation a_e_em88jxrxpmvh_0bfaaa41 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_12v9xd00e4qr"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_em88jxrxpmvh_54a1c11d {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_1a9af3tfvvfp"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_stdio"; }
    }
    allocation a_e_em88jxrxpmvh_87445e00 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_27tj0ms20w6b"; targetPath = "src/client/model-readers.ts"; targetSymbol = "src/client/model-readers"; }
    }
    allocation a_e_em88jxrxpmvh_449d54ef {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_em88jxrxpmvh_7b3dd0ce {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_em88jxrxpmvh_112d1e6b {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_3bdhdw10mkmy"; targetPath = "crates/sysml-core/src/pipeline.rs"; targetSymbol = "crates::sysml-core::pipeline::load_files"; }
    }
    allocation a_e_em88jxrxpmvh_3b2ab548 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_3bpygnrwd2mw"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_with"; }
    }
    allocation a_e_em88jxrxpmvh_f60f76b4 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_6fztgjacay5x"; targetPath = "src/client/project-options.ts"; targetSymbol = "src/client/project-options"; }
    }
    allocation a_e_em88jxrxpmvh_6a856469 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_em88jxrxpmvh_aa6cd12f {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_htszsgz64kjb"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver::resolve_dependencies"; }
    }
    allocation a_e_em88jxrxpmvh_beed462a {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_m34rjpykcx47"; targetPath = "src/tree/tree-model.ts"; targetSymbol = "src/tree/tree-model#childNodes"; }
    }
    allocation a_e_em88jxrxpmvh_83c058c2 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_em88jxrxpmvh_45ee5cce {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_qhtv9re97xar"; targetPath = "src/tree/options.ts"; targetSymbol = "src/tree/options"; }
    }
    allocation a_e_em88jxrxpmvh_d0f8df4e {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_r16ydgtvh5se"; targetPath = "src/tree/project-roots.ts"; targetSymbol = "src/tree/project-roots#treeRoots"; }
    }
    allocation a_e_em88jxrxpmvh_1b7790db {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_em88jxrxpmvh_61b790a0 {
        @Allocation { source = "e_em88jxrxpmvh"; target = "e_z2g6swchent6"; targetPath = "src/tree/related.ts"; targetSymbol = "src/tree/related"; }
    }
    allocation a_e_en7yek497fxd_83c058c2 {
        @Allocation { source = "e_en7yek497fxd"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_escq29j3tpn6_e77039be {
        @Allocation { source = "e_escq29j3tpn6"; target = "e_6jmftrwtrdhk"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist::complete"; }
    }
    allocation a_e_escq29j3tpn6_9255653b {
        @Allocation { source = "e_escq29j3tpn6"; target = "e_p23eyym4ngzb"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist::complete_with"; }
    }
    allocation a_e_et48r7y67byj_7d17e1c8 {
        @Allocation { source = "e_et48r7y67byj"; target = "e_3te9hqmdf952"; targetPath = "crates/sysml-core/src/ids/live.rs"; targetSymbol = "crates::sysml-core::ids::live::reconcile_broken"; }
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
    allocation a_e_f0vq77mv4cwx_199cc619 {
        @Allocation { source = "e_f0vq77mv4cwx"; target = "e_f38m47cwkajm"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::tree"; }
    }
    allocation a_e_f0vq77mv4cwx_26ef5e22 {
        @Allocation { source = "e_f0vq77mv4cwx"; target = "e_h32864hgtmc2"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::tree_without"; }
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
    allocation a_e_f334qwbx539c_a74eae18 {
        @Allocation { source = "e_f334qwbx539c"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_f4tvb1j2p22f_927ec3ec {
        @Allocation { source = "e_f4tvb1j2p22f"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_f5ycz8d72yz2_55fd6744 {
        @Allocation { source = "e_f5ycz8d72yz2"; target = "e_816nmwh3whmw"; targetPath = "src/diagram/read-settled.ts"; targetSymbol = "src/diagram/read-settled"; }
    }
    allocation a_e_f84gvt5ns03e_1b7790db {
        @Allocation { source = "e_f84gvt5ns03e"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_f8jzyh8bnmew_1976ad81 {
        @Allocation { source = "e_f8jzyh8bnmew"; target = "e_ffsws6dqnaph"; targetPath = "crates/sysml-cli/src/query_cmd.rs"; targetSymbol = "crates::sysml-cli::query_cmd"; }
    }
    allocation a_e_fa8cphq5hb62_ede49c6b {
        @Allocation { source = "e_fa8cphq5hb62"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_fa8cphq5hb62_ef4bacef {
        @Allocation { source = "e_fa8cphq5hb62"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_fc2dvjn1ncaf_daac3b6a {
        @Allocation { source = "e_fc2dvjn1ncaf"; target = "e_61n5a74sbr0z"; targetPath = "src/webview/diagram/route-simplify.ts"; targetSymbol = "src/webview/diagram/route-simplify#simplifyRoutes"; }
    }
    allocation a_e_fcqyza7tp7cr_a1bc1594 {
        @Allocation { source = "e_fcqyza7tp7cr"; targetGlob = "crates/sysml-cli/src/{verbs,query_cmd,index_cmd,apply_cmd}.rs"; }
    }
    allocation a_e_fcxc6tt2pbb5_428e328d {
        @Allocation { source = "e_fcxc6tt2pbb5"; targetGlob = "src/diagram/{resolve,relations}.ts"; }
    }
    allocation a_e_fcxc6tt2pbb5_271ad02c {
        @Allocation { source = "e_fcxc6tt2pbb5"; target = "e_5fr3esw78kew"; targetPath = "src/diagram/source-mapper.ts"; targetSymbol = "src/diagram/source-mapper"; }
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
    allocation a_e_fss2eyp383ds_157e4dbd {
        @Allocation { source = "e_fss2eyp383ds"; target = "e_0tpgw08njax3"; targetPath = "crates/sysml-core/src/ids/migrate.rs"; targetSymbol = "crates::sysml-core::ids::migrate::migrate"; }
    }
    allocation a_e_ftr5g4yydphf_5fef8f30 {
        @Allocation { source = "e_ftr5g4yydphf"; target = "e_2j20cjbh0zbz"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider#keepSelectionAcrossRefresh"; }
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
    allocation a_e_g38923dmgcg1_9e34e246 {
        @Allocation { source = "e_g38923dmgcg1"; target = "e_rakjf71q7css"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::write_record"; }
    }
    allocation a_e_g65q8f4h0tya_475dcb4e {
        @Allocation { source = "e_g65q8f4h0tya"; target = "e_wqxghn8aqttv"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::serve"; }
    }
    allocation a_e_g65q8f4h0tya_aa2cce7f {
        @Allocation { source = "e_g65q8f4h0tya"; target = "e_z4ms3d2wq5n6"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp"; }
    }
    allocation a_e_g6aayzbcpeg3_4b4c24ea {
        @Allocation { source = "e_g6aayzbcpeg3"; target = "e_h0g8n96zysak"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run::extract_to_disk"; }
    }
    allocation a_e_gbxh3q986e8v_0962d48c {
        @Allocation { source = "e_gbxh3q986e8v"; target = "e_zhy97xd0c781"; targetPath = "crates/sysml-core/src/edit/expression.rs"; targetSymbol = "crates::sysml-core::edit::expression"; }
    }
    allocation a_e_gbxxqqbx7kkf_950b404b {
        @Allocation { source = "e_gbxxqqbx7kkf"; target = "e_jm93chf4h43e"; targetPath = "crates/sysml-core/src/ids/ignore.rs"; targetSymbol = "crates::sysml-core::ids::ignore::ensure_ignored"; }
    }
    allocation a_e_gcqv9qyfp8s8_703f5494 {
        @Allocation { source = "e_gcqv9qyfp8s8"; targetGlob = "src/requirements/{document-model,queries,relations,view-model,matrix,matrix-attributes,configurations,planning}.ts"; }
    }
    allocation a_e_gcqv9qyfp8s8_2643ca38 {
        @Allocation { source = "e_gcqv9qyfp8s8"; target = "e_2ctt68v6tmr9"; targetPath = "src/shared/code-ref.ts"; targetSymbol = "src/shared/code-ref"; }
    }
    allocation a_e_gdb47nwpqca0_89a4038f {
        @Allocation { source = "e_gdb47nwpqca0"; targetGlob = "crates/sysml-ls/src/{socket,winpipe}.rs"; }
    }
    allocation a_e_gdtjk3yyw8nm_d2b1e408 {
        @Allocation { source = "e_gdtjk3yyw8nm"; target = "e_xfyb956gyjms"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server"; }
    }
    allocation a_e_gdxs8vaq5119_449d54ef {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_gdxs8vaq5119_bb1e245e {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_38bytakmvp51"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::scan"; }
    }
    allocation a_e_gdxs8vaq5119_112d1e6b {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_3bdhdw10mkmy"; targetPath = "crates/sysml-core/src/pipeline.rs"; targetSymbol = "crates::sysml-core::pipeline::load_files"; }
    }
    allocation a_e_gdxs8vaq5119_8f0ff586 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_7zmgevd6q00w"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::note_unsaved"; }
    }
    allocation a_e_gdxs8vaq5119_0cad20bf {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_gdxs8vaq5119_39cbc375 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_gdxs8vaq5119_6a856469 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_gdxs8vaq5119_27fe84aa {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_aqthcx47jj6f"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::apply_ops_once"; }
    }
    allocation a_e_gdxs8vaq5119_29d1a6ae {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_dw093bgkp3xb"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::save_sidecar"; }
    }
    allocation a_e_gdxs8vaq5119_1976ad81 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_ffsws6dqnaph"; targetPath = "crates/sysml-cli/src/query_cmd.rs"; targetSymbol = "crates::sysml-cli::query_cmd"; }
    }
    allocation a_e_gdxs8vaq5119_a940342b {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_fxxwjaj59psf"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::load"; }
    }
    allocation a_e_gdxs8vaq5119_212b0375 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_jyw2mc7w83by"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::unsaved_once"; }
    }
    allocation a_e_gdxs8vaq5119_5864d34c {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_mscymjh7ehzq"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::find"; }
    }
    allocation a_e_gdxs8vaq5119_83c058c2 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_gdxs8vaq5119_6974fa14 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_nknmwt1qyxhc"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::load_with"; }
    }
    allocation a_e_gdxs8vaq5119_6fba8cb1 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_s13tdzp2hkfm"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::call_once"; }
    }
    allocation a_e_gdxs8vaq5119_f2da6fb2 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_tvsxf5tst4jx"; targetPath = "crates/sysml-cli/src/discovery.rs"; targetSymbol = "crates::sysml-cli::discovery::elsewhere_note"; }
    }
    allocation a_e_gdxs8vaq5119_624366c3 {
        @Allocation { source = "e_gdxs8vaq5119"; target = "e_w0ds7n0j9d21"; targetPath = "crates/sysml-cli/src/verbs.rs"; targetSymbol = "crates::sysml-cli::verbs::unsaved"; }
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
    allocation a_e_gk2kxva5zc49_7da495e0 {
        @Allocation { source = "e_gk2kxva5zc49"; target = "e_51he6b7k019p"; targetPath = "src/client/format-commands.ts"; targetSymbol = "src/client/format-commands"; }
    }
    allocation a_e_gk2kxva5zc49_45154928 {
        @Allocation { source = "e_gk2kxva5zc49"; target = "e_f2aqfft8qphs"; targetPath = "src/client/format-host.ts"; targetSymbol = "src/client/format-host"; }
    }
    allocation a_e_gkkhns2txc04_bd2217df {
        @Allocation { source = "e_gkkhns2txc04"; target = "e_90jepazk72qb"; targetPath = "crates/sysml-ls/src/projects.rs"; targetSymbol = "crates::sysml-ls::projects"; }
    }
    allocation a_e_gmbq5kkm0va2_af51c073 {
        @Allocation { source = "e_gmbq5kkm0va2"; target = "e_awj7b3t4nqnq"; targetPath = ".github/workflows/deploy-branch-only.yml"; targetSymbol = ".github/workflows/deploy-branch-only.yml"; }
    }
    allocation a_e_gp4smbd85cv1_97225164 {
        @Allocation { source = "e_gp4smbd85cv1"; target = "e_dfp7an5f6m1r"; targetPath = "src/diagram/agent-service.ts"; targetSymbol = "src/diagram/agent-service"; }
    }
    allocation a_e_grfrsf4hfw66_ede49c6b {
        @Allocation { source = "e_grfrsf4hfw66"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_grxhzwatg1q7_36cc9660 {
        @Allocation { source = "e_grxhzwatg1q7"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_grxhzwatg1q7_e4f73650 {
        @Allocation { source = "e_grxhzwatg1q7"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_gsz5gqecm93p_431e2186 {
        @Allocation { source = "e_gsz5gqecm93p"; target = "e_afe610amvf95"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_delete_behavior"; }
    }
    allocation a_e_gsz5gqecm93p_1e647a05 {
        @Allocation { source = "e_gsz5gqecm93p"; target = "e_h5e47kdfvg2h"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_reconnect"; }
    }
    allocation a_e_gsz5gqecm93p_b5f5fb43 {
        @Allocation { source = "e_gsz5gqecm93p"; target = "e_v15cmg4zenpz"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_add_succession"; }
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
    allocation a_e_h2qnq5axd596_1500a26f {
        @Allocation { source = "e_h2qnq5axd596"; target = "e_8skzg27f95hq"; targetPath = "crates/sysml-cli/src/fmt_cmd.rs"; targetSymbol = "crates::sysml-cli::fmt_cmd::select"; }
    }
    allocation a_e_h2qnq5axd596_ca14faf8 {
        @Allocation { source = "e_h2qnq5axd596"; target = "e_aazdc7w16c71"; targetPath = "crates/sysml-cli/src/fmt_cmd.rs"; targetSymbol = "crates::sysml-cli::fmt_cmd::run"; }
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
    allocation a_e_hm953wyqd9a4_c179b56a {
        @Allocation { source = "e_hm953wyqd9a4"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_hm953wyqd9a4_477f78d8 {
        @Allocation { source = "e_hm953wyqd9a4"; target = "e_895v0drnxp03"; targetPath = "src/diagram/origins.ts"; targetSymbol = "src/diagram/origins"; }
    }
    allocation a_e_hm953wyqd9a4_1a1c42ed {
        @Allocation { source = "e_hm953wyqd9a4"; target = "e_d1dnjd90nsa6"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#openInside"; }
    }
    allocation a_e_hm953wyqd9a4_95a615c6 {
        @Allocation { source = "e_hm953wyqd9a4"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_hm953wyqd9a4_5aa57efa {
        @Allocation { source = "e_hm953wyqd9a4"; target = "e_sj9cebcpjqrr"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#goUp"; }
    }
    allocation a_e_hm953wyqd9a4_e84a7af8 {
        @Allocation { source = "e_hm953wyqd9a4"; target = "e_tb3fwbbehe2a"; targetPath = "src/webview/diagram/path-strip.ts"; targetSymbol = "src/webview/diagram/path-strip"; }
    }
    allocation a_e_hpnnyf9zgem5_0d7e71b6 {
        @Allocation { source = "e_hpnnyf9zgem5"; target = "e_kzb9znxfr01e"; targetPath = "crates/sysml-core/src/ids/reconcile.rs"; targetSymbol = "crates::sysml-core::ids::reconcile"; }
    }
    allocation a_e_hqm2d2234kpt_c8f7cc71 {
        @Allocation { source = "e_hqm2d2234kpt"; target = "e_5t6msqvhr8w3"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#shownInList"; }
    }
    allocation a_e_hqm2d2234kpt_7ff7a1cc {
        @Allocation { source = "e_hqm2d2234kpt"; target = "e_8hxy3w0afqsw"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#showInDiagram"; }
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
    allocation a_e_hwhj8kdcfjf0_e77039be {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_6jmftrwtrdhk"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist::complete"; }
    }
    allocation a_e_hwhj8kdcfjf0_83c058c2 {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_hwhj8kdcfjf0_9255653b {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_p23eyym4ngzb"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist::complete_with"; }
    }
    allocation a_e_hwhj8kdcfjf0_1b7790db {
        @Allocation { source = "e_hwhj8kdcfjf0"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_hx6kmmpbr3js_0fab9818 {
        @Allocation { source = "e_hx6kmmpbr3js"; targetGlob = "crates/sysml-planning/src/*.rs"; }
    }
    allocation a_e_hxytb1j99x3q_d4e559fa {
        @Allocation { source = "e_hxytb1j99x3q"; target = "e_ezw2kyq3qg3s"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg#wrapStandalone"; }
    }
    allocation a_e_hxytb1j99x3q_b0ebeabe {
        @Allocation { source = "e_hxytb1j99x3q"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_hxytb1j99x3q_160b1666 {
        @Allocation { source = "e_hxytb1j99x3q"; target = "e_xaytm4ja7ga0"; targetPath = "src/webview/diagram/export-map.ts"; targetSymbol = "src/webview/diagram/export-map"; }
    }
    allocation a_e_hxytb1j99x3q_d3adccc8 {
        @Allocation { source = "e_hxytb1j99x3q"; target = "e_z8ywnpm3xjxt"; targetPath = "src/webview/diagram/summary.ts"; targetSymbol = "src/webview/diagram/summary#diagramDescription"; }
    }
    allocation a_e_hy95txm9156z_84180b7d {
        @Allocation { source = "e_hy95txm9156z"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_j16nqpz5zgeb_45dae33d {
        @Allocation { source = "e_j16nqpz5zgeb"; target = "e_rv8x097m4bza"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::read_lock"; }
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
    allocation a_e_ja6sbd04s3t0_af943e4b {
        @Allocation { source = "e_ja6sbd04s3t0"; target = "e_qncgn04f5rq7"; targetPath = "architecture/tools/plan.py"; targetSymbol = "architecture/tools/plan.py"; }
    }
    allocation a_e_ja6sbd04s3t0_beb6acc1 {
        @Allocation { source = "e_ja6sbd04s3t0"; target = "e_wkmtj691gr1p"; targetPath = "architecture/planning/library.sysml"; targetSymbol = "architecture/planning/library.sysml"; }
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
    allocation a_e_jk6yxdfk7qm8_81e0862f {
        @Allocation { source = "e_jk6yxdfk7qm8"; target = "e_v8wsf0wpwgv3"; targetPath = "src/tree/drop.ts"; targetSymbol = "src/tree/drop#planTreeDrop"; }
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
    allocation a_e_jqnqc7jx5c84_449d54ef {
        @Allocation { source = "e_jqnqc7jx5c84"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_jqnqc7jx5c84_6a856469 {
        @Allocation { source = "e_jqnqc7jx5c84"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_jrks3g84x2fd_aa6cd12f {
        @Allocation { source = "e_jrks3g84x2fd"; target = "e_htszsgz64kjb"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver::resolve_dependencies"; }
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
    allocation a_e_k01b5a401q16_3b9e3710 {
        @Allocation { source = "e_k01b5a401q16"; target = "e_00x4hn3sj5yk"; targetPath = "src/webview/diagram/channel-router.ts"; targetSymbol = "src/webview/diagram/channel-router#routeChannels"; }
    }
    allocation a_e_k0atbg5efk2p_e3b59839 {
        @Allocation { source = "e_k0atbg5efk2p"; target = "e_7zmrxnmp6yt6"; targetPath = "crates/sysml-core/src/syntax_kind.rs"; targetSymbol = "crates::sysml-core::syntax_kind"; }
    }
    allocation a_e_k0atbg5efk2p_3dddea9a {
        @Allocation { source = "e_k0atbg5efk2p"; target = "e_yezyanzwm55v"; targetPath = "crates/sysml-core/src/lexer.rs"; targetSymbol = "crates::sysml-core::lexer::lex"; }
    }
    allocation a_e_k0f37bbhspbh_b0ebeabe {
        @Allocation { source = "e_k0f37bbhspbh"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_k1yanvfg5d5p_2b0281d7 {
        @Allocation { source = "e_k1yanvfg5d5p"; targetGlob = "src/webview/requirements/{matrix-view,configurations-view}.ts"; }
    }
    allocation a_e_k1zvcfyf99jf_0fab9818 {
        @Allocation { source = "e_k1zvcfyf99jf"; targetGlob = "crates/sysml-planning/src/*.rs"; }
    }
    allocation a_e_k1zvcfyf99jf_0cad20bf {
        @Allocation { source = "e_k1zvcfyf99jf"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_k1zvcfyf99jf_39cbc375 {
        @Allocation { source = "e_k1zvcfyf99jf"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_k1zvcfyf99jf_b4c12a11 {
        @Allocation { source = "e_k1zvcfyf99jf"; target = "e_a5ap2j6g30mg"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::init"; }
    }
    allocation a_e_k1zvcfyf99jf_e20ba079 {
        @Allocation { source = "e_k1zvcfyf99jf"; target = "e_cwatt0at9jkg"; targetPath = "crates/sysml-core/src/init.rs"; targetSymbol = "crates::sysml-core::init::resolve"; }
    }
    allocation a_e_k1zvcfyf99jf_597cd0b9 {
        @Allocation { source = "e_k1zvcfyf99jf"; target = "e_mkp68gye6ggr"; targetPath = "crates/sysml-physical/src/init.rs"; targetSymbol = "crates::sysml-physical::init::table_text"; }
    }
    allocation a_e_k1zvcfyf99jf_564fe29e {
        @Allocation { source = "e_k1zvcfyf99jf"; target = "e_nwrdca0gmpcw"; targetPath = "crates/sysml-core/src/init.rs"; targetSymbol = "crates::sysml-core::init::write_files"; }
    }
    allocation a_e_k1zvcfyf99jf_ea336c0c {
        @Allocation { source = "e_k1zvcfyf99jf"; target = "e_z4b5nar4seag"; targetPath = "crates/sysml-physical/src/init.rs"; targetSymbol = "crates::sysml-physical::init::find"; }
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
    allocation a_e_k58mej22me11_f111bf96 {
        @Allocation { source = "e_k58mej22me11"; target = "e_pfa0kmrs2a64"; targetPath = "crates/sysml-cli/src/main.rs"; targetSymbol = "crates::sysml-cli"; }
    }
    allocation a_e_k58mej22me11_59500f0f {
        @Allocation { source = "e_k58mej22me11"; target = "e_z7g9r09vymwt"; targetPath = "crates/sysml-cli/src/args.rs"; targetSymbol = "crates::sysml-cli::args"; }
    }
    allocation a_e_k6q354h9sd9w_54a1c11d {
        @Allocation { source = "e_k6q354h9sd9w"; target = "e_1a9af3tfvvfp"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_stdio"; }
    }
    allocation a_e_k6q354h9sd9w_3b2ab548 {
        @Allocation { source = "e_k6q354h9sd9w"; target = "e_3bpygnrwd2mw"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls::run_with"; }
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
    allocation a_e_kccj1ck72jv4_d59d07d8 {
        @Allocation { source = "e_kccj1ck72jv4"; targetGlob = "src/webview/diagram/{routing,routing-intents,route-edit,drawn-routes,channel-router,crossings,labels,label-on-line,line-overlap,snap,loops,geometry,metrics,bar}.ts"; }
    }
    allocation a_e_kcsgwvmfp4e8_d2ee2d9e {
        @Allocation { source = "e_kcsgwvmfp4e8"; target = "e_nw2hf85a4fa3"; targetPath = "crates/sysml-core/src/edit/insert.rs"; targetSymbol = "crates::sysml-core::edit::insert::plan_create"; }
    }
    allocation a_e_kcsgwvmfp4e8_8df8fa91 {
        @Allocation { source = "e_kcsgwvmfp4e8"; target = "e_rw0pn81fj1m8"; targetPath = "crates/sysml-core/src/edit/insert.rs"; targetSymbol = "crates::sysml-core::edit::insert::insert_decls"; }
    }
    allocation a_e_kcxqxed9cv53_f1e6a419 {
        @Allocation { source = "e_kcxqxed9cv53"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_kfkqk57dtk76_1b7790db {
        @Allocation { source = "e_kfkqk57dtk76"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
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
    allocation a_e_kry3qjsz5gwb_630ef015 {
        @Allocation { source = "e_kry3qjsz5gwb"; targetGlob = "src/webview/diagram/{auto-layout,layout-score}.ts"; }
    }
    allocation a_e_kry3qjsz5gwb_c179b56a {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_kry3qjsz5gwb_88b85041 {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_0yhf3p7923jz"; targetPath = "src/webview/diagram/keep-routes.ts"; targetSymbol = "src/webview/diagram/keep-routes#carryRoute"; }
    }
    allocation a_e_kry3qjsz5gwb_01f75863 {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_23swfa5fj73x"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing#routeIntentFailures"; }
    }
    allocation a_e_kry3qjsz5gwb_daac3b6a {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_61n5a74sbr0z"; targetPath = "src/webview/diagram/route-simplify.ts"; targetSymbol = "src/webview/diagram/route-simplify#simplifyRoutes"; }
    }
    allocation a_e_kry3qjsz5gwb_c71763ec {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_az2a09r5ew5j"; targetPath = "src/webview/diagram/auto-layout.ts"; targetSymbol = "src/webview/diagram/auto-layout"; }
    }
    allocation a_e_kry3qjsz5gwb_3aa78806 {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_d3nqqv71ycn2"; targetPath = "src/webview/diagram/keep-routes.ts"; targetSymbol = "src/webview/diagram/keep-routes#keepRoutes"; }
    }
    allocation a_e_kry3qjsz5gwb_95b50949 {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_f13ftdcxe1wp"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing#routeOrthogonal"; }
    }
    allocation a_e_kry3qjsz5gwb_f8369230 {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_gvvfx6srgavh"; targetPath = "src/webview/diagram/layout-strategies.ts"; targetSymbol = "src/webview/diagram/layout-strategies"; }
    }
    allocation a_e_kry3qjsz5gwb_450237bc {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_jqd5bs9svfa2"; targetPath = "src/diagram/edits.ts"; targetSymbol = "src/diagram/edits"; }
    }
    allocation a_e_kry3qjsz5gwb_b53a3010 {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_na3q9wezygfk"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout#layoutDiagram"; }
    }
    allocation a_e_kry3qjsz5gwb_38e4a820 {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_sptj43qhztsj"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout"; }
    }
    allocation a_e_kry3qjsz5gwb_3425f034 {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_xz089hvwmx2w"; targetPath = "src/webview/diagram/bar.ts"; targetSymbol = "src/webview/diagram/bar"; }
    }
    allocation a_e_kry3qjsz5gwb_7b680bbd {
        @Allocation { source = "e_kry3qjsz5gwb"; target = "e_zr9whr5dhenz"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing#edgeRoute"; }
    }
    allocation a_e_ksxpcj9gnp5k_01f75863 {
        @Allocation { source = "e_ksxpcj9gnp5k"; target = "e_23swfa5fj73x"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing#routeIntentFailures"; }
    }
    allocation a_e_ksxpcj9gnp5k_95b50949 {
        @Allocation { source = "e_ksxpcj9gnp5k"; target = "e_f13ftdcxe1wp"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing#routeOrthogonal"; }
    }
    allocation a_e_ksxpcj9gnp5k_7b680bbd {
        @Allocation { source = "e_ksxpcj9gnp5k"; target = "e_zr9whr5dhenz"; targetPath = "src/webview/diagram/routing.ts"; targetSymbol = "src/webview/diagram/routing#edgeRoute"; }
    }
    allocation a_e_kt63r049156q_08d39486 {
        @Allocation { source = "e_kt63r049156q"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_kt63r049156q_40d64c64 {
        @Allocation { source = "e_kt63r049156q"; target = "e_b3c9z5gyhzg6"; targetPath = "src/diagram/reconcile.ts"; targetSymbol = "src/diagram/reconcile"; }
    }
    allocation a_e_kt63r049156q_5defae56 {
        @Allocation { source = "e_kt63r049156q"; target = "e_cc1a379pkn96"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session#noteExternalChange"; }
    }
    allocation a_e_kt63r049156q_95a615c6 {
        @Allocation { source = "e_kt63r049156q"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_kt63r049156q_564e7354 {
        @Allocation { source = "e_kt63r049156q"; target = "e_qvxyy074v29d"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session"; }
    }
    allocation a_e_kt63r049156q_4faf90e4 {
        @Allocation { source = "e_kt63r049156q"; target = "e_tdf58m3wahpm"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session#decideSave"; }
    }
    allocation a_e_kt63r049156q_9a167860 {
        @Allocation { source = "e_kt63r049156q"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_kt63r049156q_4b4a6d3d {
        @Allocation { source = "e_kt63r049156q"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
    }
    allocation a_e_kvemvdxdj81d_b4c9a4a1 {
        @Allocation { source = "e_kvemvdxdj81d"; target = "e_0e696nt590kw"; targetPath = "crates/sysml-core/src/edit/behavior_model.rs"; targetSymbol = "crates::sysml-core::edit::behavior_model::state_actions"; }
    }
    allocation a_e_kvemvdxdj81d_c942f910 {
        @Allocation { source = "e_kvemvdxdj81d"; target = "e_4jzd73m8sd8t"; targetPath = "crates/sysml-core/src/edit/behavior_model.rs"; targetSymbol = "crates::sysml-core::edit::behavior_model::analyze"; }
    }
    allocation a_e_kvemvdxdj81d_61d2b2fc {
        @Allocation { source = "e_kvemvdxdj81d"; target = "e_z89ccax9k349"; targetPath = "crates/sysml-core/src/edit/behavior_model.rs"; targetSymbol = "crates::sysml-core::edit::behavior_model::interaction_of"; }
    }
    allocation a_e_kxpf1emrkp05_b165eb0b {
        @Allocation { source = "e_kxpf1emrkp05"; target = "e_5nzhdaj68tgk"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::tree"; }
    }
    allocation a_e_ky65sny12bg6_a44ba368 {
        @Allocation { source = "e_ky65sny12bg6"; target = "e_3vbdys421kjm"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools"; }
    }
    allocation a_e_ky65sny12bg6_c60d2df2 {
        @Allocation { source = "e_ky65sny12bg6"; target = "e_rtekwjqraqze"; targetPath = "src/agent-tools/ui-support.ts"; targetSymbol = "src/agent-tools/ui-support#saveAnswerAllowed"; }
    }
    allocation a_e_m31fv0v3ddxk_84180b7d {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_m31fv0v3ddxk_60404c7f {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_e7cpwm8vq8bs"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run::check_dir"; }
    }
    allocation a_e_m31fv0v3ddxk_4b4c24ea {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_h0g8n96zysak"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run::extract_to_disk"; }
    }
    allocation a_e_m31fv0v3ddxk_c49636c9 {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_hftn95r5mbd9"; targetPath = "crates/sysml-cli/src/check_cmd.rs"; targetSymbol = "crates::sysml-cli::check_cmd"; }
    }
    allocation a_e_m31fv0v3ddxk_ede49c6b {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_m31fv0v3ddxk_ef4bacef {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_m31fv0v3ddxk_f93634ff {
        @Allocation { source = "e_m31fv0v3ddxk"; target = "e_y3vdwycecnbd"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check::check"; }
    }
    allocation a_e_m4k8df8rt5nr_086e5475 {
        @Allocation { source = "e_m4k8df8rt5nr"; target = "e_axxqwz1d717f"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check"; }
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
    allocation a_e_m8b7y3hftrvc_d0938b61 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_m8b7y3hftrvc_8519119c {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_8xmz144bgtnb"; targetPath = "src/requirements/controller.ts"; targetSymbol = "src/requirements/controller"; }
    }
    allocation a_e_m8b7y3hftrvc_831a0b40 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_m8b7y3hftrvc_a5c732b0 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_m8b7y3hftrvc_5d62ad8c {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_h8byqtv9nztp"; targetPath = "crates/sysml-core/src/edit/add_member.rs"; targetSymbol = "crates::sysml-core::edit::add_member"; }
    }
    allocation a_e_m8b7y3hftrvc_f5717984 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_m8b7y3hftrvc_5386177e {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
    }
    allocation a_e_m8b7y3hftrvc_a38e6fa1 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_r733yrwgmzmb"; targetPath = "src/webview/requirements/doc-menu.ts"; targetSymbol = "src/webview/requirements/doc-menu#statusClass"; }
    }
    allocation a_e_m8b7y3hftrvc_7d3fcfbc {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_v5w8484hbsqs"; targetPath = "src/requirements/intent-guard.ts"; targetSymbol = "src/requirements/intent-guard"; }
    }
    allocation a_e_m8b7y3hftrvc_c88e4680 {
        @Allocation { source = "e_m8b7y3hftrvc"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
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
    allocation a_e_man5j9rntavp_86d42137 {
        @Allocation { source = "e_man5j9rntavp"; target = "e_2z8zmhdbdh2v"; targetPath = "src/webview/diagram/layout-groups.ts"; targetSymbol = "src/webview/diagram/layout-groups#layoutByAlgorithm"; }
    }
    allocation a_e_man5j9rntavp_ba2a2c67 {
        @Allocation { source = "e_man5j9rntavp"; target = "e_4erdwsmyqayy"; targetPath = "src/webview/diagram/layout-groups.ts"; targetSymbol = "src/webview/diagram/layout-groups#line"; }
    }
    allocation a_e_man5j9rntavp_2cdc6d89 {
        @Allocation { source = "e_man5j9rntavp"; target = "e_fjh4dc3tr18x"; targetPath = "src/webview/diagram/layout-groups.ts"; targetSymbol = "src/webview/diagram/layout-groups#withGroups"; }
    }
    allocation a_e_mebqpf6qrk1e_5320d5fd {
        @Allocation { source = "e_mebqpf6qrk1e"; target = "e_5kecrh1xzbyd"; targetPath = "src/requirements/planning.ts"; targetSymbol = "src/requirements/planning#artifactsOf"; }
    }
    allocation a_e_mebqpf6qrk1e_a7550751 {
        @Allocation { source = "e_mebqpf6qrk1e"; target = "e_6rgzp6zn8da7"; targetPath = "src/requirements/planning.ts"; targetSymbol = "src/requirements/planning#planned"; }
    }
    allocation a_e_mebqpf6qrk1e_d11bae50 {
        @Allocation { source = "e_mebqpf6qrk1e"; target = "e_xzrgkcvcng84"; targetPath = "src/requirements/planning.ts"; targetSymbol = "src/requirements/planning#effectiveStatus"; }
    }
    allocation a_e_megm1wvs3psp_19f55a1c {
        @Allocation { source = "e_megm1wvs3psp"; target = "e_w2201nrqxf4g"; targetPath = "crates/sysml-core/src/diagram/check.rs"; targetSymbol = "crates::sysml-core::diagram::check::bar_problems"; }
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
    allocation a_e_mr36s0x2gy24_ce9926e6 {
        @Allocation { source = "e_mr36s0x2gy24"; target = "e_br59wy9v3vwr"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::export_requirements"; }
    }
    allocation a_e_mscy72j455dm_14b7de24 {
        @Allocation { source = "e_mscy72j455dm"; targetGlob = "src/webview/search/**"; }
    }
    allocation a_e_mscy72j455dm_820d6e36 {
        @Allocation { source = "e_mscy72j455dm"; target = "e_v945bce1m1hz"; targetPath = "src/tree/search-view.ts"; targetSymbol = "src/tree/search-view"; }
    }
    allocation a_e_mvteq73s79x9_cfd0aca3 {
        @Allocation { source = "e_mvteq73s79x9"; target = "e_thj6tx6605gg"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check::id_report"; }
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
    allocation a_e_n1g98p2ebzq9_c179b56a {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_n1g98p2ebzq9_88b85041 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_0yhf3p7923jz"; targetPath = "src/webview/diagram/keep-routes.ts"; targetSymbol = "src/webview/diagram/keep-routes#carryRoute"; }
    }
    allocation a_e_n1g98p2ebzq9_86d42137 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_2z8zmhdbdh2v"; targetPath = "src/webview/diagram/layout-groups.ts"; targetSymbol = "src/webview/diagram/layout-groups#layoutByAlgorithm"; }
    }
    allocation a_e_n1g98p2ebzq9_08d39486 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_n1g98p2ebzq9_ba2a2c67 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_4erdwsmyqayy"; targetPath = "src/webview/diagram/layout-groups.ts"; targetSymbol = "src/webview/diagram/layout-groups#line"; }
    }
    allocation a_e_n1g98p2ebzq9_354191e4 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_8j8ptg830ym0"; targetPath = "src/diagram/groups.ts"; targetSymbol = "src/diagram/groups"; }
    }
    allocation a_e_n1g98p2ebzq9_c71763ec {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_az2a09r5ew5j"; targetPath = "src/webview/diagram/auto-layout.ts"; targetSymbol = "src/webview/diagram/auto-layout"; }
    }
    allocation a_e_n1g98p2ebzq9_3aa78806 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_d3nqqv71ycn2"; targetPath = "src/webview/diagram/keep-routes.ts"; targetSymbol = "src/webview/diagram/keep-routes#keepRoutes"; }
    }
    allocation a_e_n1g98p2ebzq9_494f0f78 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_f10dxyek3atb"; targetPath = "src/diagram/group-commands.ts"; targetSymbol = "src/diagram/group-commands"; }
    }
    allocation a_e_n1g98p2ebzq9_2cdc6d89 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_fjh4dc3tr18x"; targetPath = "src/webview/diagram/layout-groups.ts"; targetSymbol = "src/webview/diagram/layout-groups#withGroups"; }
    }
    allocation a_e_n1g98p2ebzq9_450237bc {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_jqd5bs9svfa2"; targetPath = "src/diagram/edits.ts"; targetSymbol = "src/diagram/edits"; }
    }
    allocation a_e_n1g98p2ebzq9_9a167860 {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_n1g98p2ebzq9_3f06299c {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_zjettcdh94jc"; targetPath = "src/webview/diagram/group-placement.ts"; targetSymbol = "src/webview/diagram/group-placement"; }
    }
    allocation a_e_n1g98p2ebzq9_4b4a6d3d {
        @Allocation { source = "e_n1g98p2ebzq9"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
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
    allocation a_e_ngfr13dgh5jz_0615409d {
        @Allocation { source = "e_ngfr13dgh5jz"; target = "e_96xm2w1teenj"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check::check_project"; }
    }
    allocation a_e_nh5j07apgw8g_d0938b61 {
        @Allocation { source = "e_nh5j07apgw8g"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_nj175fjhb2j0_c10c6d61 {
        @Allocation { source = "e_nj175fjhb2j0"; targetGlob = "src/markdown/{plugin,preview}.ts"; }
    }
    allocation a_e_nj175fjhb2j0_08d39486 {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_nj175fjhb2j0_48c97aa8 {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_5n0v6g240j16"; targetPath = "src/markdown/resolve.ts"; targetSymbol = "src/markdown/resolve"; }
    }
    allocation a_e_nj175fjhb2j0_e854c1b0 {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_7fwn8xba0m9v"; targetPath = "src/webview/markdown/preview.ts"; targetSymbol = "src/webview/markdown/preview"; }
    }
    allocation a_e_nj175fjhb2j0_b0ebeabe {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_nj175fjhb2j0_2988658b {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_kf1v4ta82d5a"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg#buildSvg"; }
    }
    allocation a_e_nj175fjhb2j0_b53a3010 {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_na3q9wezygfk"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout#layoutDiagram"; }
    }
    allocation a_e_nj175fjhb2j0_38e4a820 {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_sptj43qhztsj"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout"; }
    }
    allocation a_e_nj175fjhb2j0_9a167860 {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_nj175fjhb2j0_4b4a6d3d {
        @Allocation { source = "e_nj175fjhb2j0"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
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
    allocation a_e_nss4w143t504_740ef3f8 {
        @Allocation { source = "e_nss4w143t504"; target = "e_2mc3enfk6y38"; targetPath = "scripts/package-targets.ts"; targetSymbol = "scripts/package-targets"; }
    }
    allocation a_e_nss4w143t504_47f39bb3 {
        @Allocation { source = "e_nss4w143t504"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_nss4w143t504_d433052b {
        @Allocation { source = "e_nss4w143t504"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_nss4w143t504_c9cbfcb2 {
        @Allocation { source = "e_nss4w143t504"; target = "e_hkz0z59q5mwd"; targetPath = "scripts/check-vsix.ts"; targetSymbol = "scripts/check-vsix"; }
    }
    allocation a_e_nss4w143t504_8c7e41ab {
        @Allocation { source = "e_nss4w143t504"; target = "e_k2c7x2aspks0"; targetPath = "scripts/test-install.sh"; targetSymbol = "scripts/test-install.sh"; }
    }
    allocation a_e_ntez0v8tn5q3_5defae56 {
        @Allocation { source = "e_ntez0v8tn5q3"; target = "e_cc1a379pkn96"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session#noteExternalChange"; }
    }
    allocation a_e_ntez0v8tn5q3_564e7354 {
        @Allocation { source = "e_ntez0v8tn5q3"; target = "e_qvxyy074v29d"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session"; }
    }
    allocation a_e_ntez0v8tn5q3_4faf90e4 {
        @Allocation { source = "e_ntez0v8tn5q3"; target = "e_tdf58m3wahpm"; targetPath = "src/diagram/session.ts"; targetSymbol = "src/diagram/session#decideSave"; }
    }
    allocation a_e_nwdqmhhzjs89_8b5a4a60 {
        @Allocation { source = "e_nwdqmhhzjs89"; target = "e_vf80b8qvd3k0"; targetPath = "src/webview/markdown/serial.ts"; targetSymbol = "src/webview/markdown/serial"; }
    }
    allocation a_e_nx8202r6abmc_0bfaaa41 {
        @Allocation { source = "e_nx8202r6abmc"; target = "e_12v9xd00e4qr"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_nxb80qry2z6f_5fd2cfe9 {
        @Allocation { source = "e_nxb80qry2z6f"; target = "e_8vvz2h1akavz"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::check"; }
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
    allocation a_e_p231s420pjn2_35ac710a {
        @Allocation { source = "e_p231s420pjn2"; target = "e_1ha1z3sshrhk"; targetPath = "crates/sysml-core/src/tools/dodaf_tables.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_tables::render_markdown"; }
    }
    allocation a_e_p231s420pjn2_6773764b {
        @Allocation { source = "e_p231s420pjn2"; target = "e_g9ynv39en8n1"; targetPath = "crates/sysml-core/src/tools/dodaf_tables.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_tables::build_av1"; }
    }
    allocation a_e_p231s420pjn2_d531fa14 {
        @Allocation { source = "e_p231s420pjn2"; target = "e_vxyhcz9vq368"; targetPath = "crates/sysml-core/src/tools/dodaf_tables.rs"; targetSymbol = "crates::sysml-core::tools::dodaf_tables::build_sv5a"; }
    }
    allocation a_e_p7jg3mp6ffdx_17629c39 {
        @Allocation { source = "e_p7jg3mp6ffdx"; targetGlob = "crates/sysml-cli/src/{project_cmd,extension_init}.rs"; }
    }
    allocation a_e_p8bt0gqwyd88_6f1c0240 {
        @Allocation { source = "e_p8bt0gqwyd88"; target = "e_zhscwh85p6q1"; targetPath = "src/webview/diagram/lasso.ts"; targetSymbol = "src/webview/diagram/lasso"; }
    }
    allocation a_e_pckzsmqs8g6f_95a615c6 {
        @Allocation { source = "e_pckzsmqs8g6f"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_pd010zahzb4e_54710faf {
        @Allocation { source = "e_pd010zahzb4e"; target = "e_c0ha4609ztp4"; targetPath = "crates/sysml-cli/src/server_cmd.rs"; targetSymbol = "crates::sysml-cli::server_cmd"; }
    }
    allocation a_e_pd8waf772a7h_997f018a {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_3cegfnbtjj27"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_pd8waf772a7h_36cc9660 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_pd8waf772a7h_08d39486 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_pd8waf772a7h_a26d3eab {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_84zkfsydscb1"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_add_message"; }
    }
    allocation a_e_pd8waf772a7h_d0938b61 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_pd8waf772a7h_a5c732b0 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_pd8waf772a7h_f5717984 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_pd8waf772a7h_95a615c6 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_pd8waf772a7h_efccd65f {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_pd8waf772a7h_5386177e {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
    }
    allocation a_e_pd8waf772a7h_9a167860 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_pd8waf772a7h_f9045db8 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_w53a24hgb21p"; targetPath = "src/webview/diagram/connect.ts"; targetSymbol = "src/webview/diagram/connect"; }
    }
    allocation a_e_pd8waf772a7h_9031b374 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_pd8waf772a7h_6b490b00 {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_zvdkg78kf64c"; targetPath = "src/webview/diagram/sequence-layout.ts"; targetSymbol = "src/webview/diagram/sequence-layout"; }
    }
    allocation a_e_pd8waf772a7h_4b4a6d3d {
        @Allocation { source = "e_pd8waf772a7h"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
    }
    allocation a_e_pek0jbqch2tv_021f3613 {
        @Allocation { source = "e_pek0jbqch2tv"; target = "e_4wwm459we0vd"; targetPath = "crates/sysml-cli/src/diagrams_cmd.rs"; targetSymbol = "crates::sysml-cli::diagrams_cmd"; }
    }
    allocation a_e_pek0jbqch2tv_ede49c6b {
        @Allocation { source = "e_pek0jbqch2tv"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_pek0jbqch2tv_af943e4b {
        @Allocation { source = "e_pek0jbqch2tv"; target = "e_qncgn04f5rq7"; targetPath = "architecture/tools/plan.py"; targetSymbol = "architecture/tools/plan.py"; }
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
    allocation a_e_pqjpmdhyh7b5_0d7985e3 {
        @Allocation { source = "e_pqjpmdhyh7b5"; target = "e_cay897k0jg8a"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar::import_kpar"; }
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
    allocation a_e_pv4dnm96ybz2_0bfaaa41 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_12v9xd00e4qr"; targetPath = "crates/sysml-core/src/project.rs"; targetSymbol = "crates::sysml-core::project"; }
    }
    allocation a_e_pv4dnm96ybz2_5bd646e6 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_1ce1zayd5gr9"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::import"; }
    }
    allocation a_e_pv4dnm96ybz2_9fa4aa92 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_7nm8x8x9ke9v"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar::export_kpar"; }
    }
    allocation a_e_pv4dnm96ybz2_0cad20bf {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_pv4dnm96ybz2_39cbc375 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_pv4dnm96ybz2_0d7985e3 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_cay897k0jg8a"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar::import_kpar"; }
    }
    allocation a_e_pv4dnm96ybz2_ae7d4e2c {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_mdesjn9rnwpp"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest::parse_manifest"; }
    }
    allocation a_e_pv4dnm96ybz2_e4133015 {
        @Allocation { source = "e_pv4dnm96ybz2"; target = "e_z75z30hm6may"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::export"; }
    }
    allocation a_e_pxp1vp5h3jch_552b9ba0 {
        @Allocation { source = "e_pxp1vp5h3jch"; target = "e_x8j72h9yxenq"; targetPath = "scripts/generate-skills.ts"; targetSymbol = "scripts/generate-skills"; }
    }
    allocation a_e_pxqb0cstanz4_449d54ef {
        @Allocation { source = "e_pxqb0cstanz4"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_pxqb0cstanz4_6a856469 {
        @Allocation { source = "e_pxqb0cstanz4"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_pyyg99fe1p7g_02a24bc9 {
        @Allocation { source = "e_pyyg99fe1p7g"; targetGlob = "crates/sysml-core/src/{glob,project}.rs"; }
    }
    allocation a_e_pzbtqyq12r84_c51d5d98 {
        @Allocation { source = "e_pzbtqyq12r84"; target = "e_50t8se6qj4pw"; targetPath = "src/tree/filters.ts"; targetSymbol = "src/tree/filters"; }
    }
    allocation a_e_q010pqeqq03j_b5f7c89f {
        @Allocation { source = "e_q010pqeqq03j"; target = "e_40x29h1t1a0m"; targetPath = "crates/sysml-core/src/diagram/migrate.rs"; targetSymbol = "crates::sysml-core::diagram::migrate::refresh"; }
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
    allocation a_e_q7zktteayjhw_95a615c6 {
        @Allocation { source = "e_q7zktteayjhw"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_qahdsq7qanha_d433052b {
        @Allocation { source = "e_qahdsq7qanha"; target = "e_aacq421rpf0s"; targetPath = "esbuild.mjs"; targetSymbol = "esbuild.mjs"; }
    }
    allocation a_e_qb31ejbbzf0h_95a615c6 {
        @Allocation { source = "e_qb31ejbbzf0h"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_qb9abrv4wz0y_e77039be {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_6jmftrwtrdhk"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist::complete"; }
    }
    allocation a_e_qb9abrv4wz0y_441193f9 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_9jdag1y5jaqa"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist::hover"; }
    }
    allocation a_e_qb9abrv4wz0y_83c058c2 {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_qb9abrv4wz0y_9255653b {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_p23eyym4ngzb"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist::complete_with"; }
    }
    allocation a_e_qb9abrv4wz0y_1b7790db {
        @Allocation { source = "e_qb9abrv4wz0y"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_qba2pzh0jqt6_95f2e2b0 {
        @Allocation { source = "e_qba2pzh0jqt6"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_qba2pzh0jqt6_a5c732b0 {
        @Allocation { source = "e_qba2pzh0jqt6"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_qba2pzh0jqt6_f5717984 {
        @Allocation { source = "e_qba2pzh0jqt6"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_qba2pzh0jqt6_8f134284 {
        @Allocation { source = "e_qba2pzh0jqt6"; target = "e_m6szwmbcprge"; targetPath = "src/client/reverse-requests.ts"; targetSymbol = "src/client/reverse-requests"; }
    }
    allocation a_e_qba2pzh0jqt6_1b7790db {
        @Allocation { source = "e_qba2pzh0jqt6"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_qba2pzh0jqt6_108b84fd {
        @Allocation { source = "e_qba2pzh0jqt6"; target = "e_xsnbq1d6qx8c"; targetPath = "crates/sysml-ls/src/hub.rs"; targetSymbol = "crates::sysml-ls::hub"; }
    }
    allocation a_e_qmpy3v0k4st4_c88e4680 {
        @Allocation { source = "e_qmpy3v0k4st4"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
    }
    allocation a_e_qq1cr6gpq2w6_9c27ac4d {
        @Allocation { source = "e_qq1cr6gpq2w6"; targetGlob = "crates/sysml-physical/src/extract/**"; }
    }
    allocation a_e_qq1cr6gpq2w6_44901415 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_7y3a2jsm9hvy"; targetPath = "crates/sysml-physical/src/library.rs"; targetSymbol = "crates::sysml-physical::library"; }
    }
    allocation a_e_qq1cr6gpq2w6_0cad20bf {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_qq1cr6gpq2w6_39cbc375 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_qq1cr6gpq2w6_4b4c24ea {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_h0g8n96zysak"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run::extract_to_disk"; }
    }
    allocation a_e_qq1cr6gpq2w6_06bbf14a {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_kphh2p4yht02"; targetPath = "crates/sysml-physical/src/config.rs"; targetSymbol = "crates::sysml-physical::config::parse_physical"; }
    }
    allocation a_e_qq1cr6gpq2w6_0d7e71b6 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_kzb9znxfr01e"; targetPath = "crates/sysml-core/src/ids/reconcile.rs"; targetSymbol = "crates::sysml-core::ids::reconcile"; }
    }
    allocation a_e_qq1cr6gpq2w6_50a52025 {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_m5yd5rkqb3w7"; targetPath = "crates/sysml-physical/src/model.rs"; targetSymbol = "crates::sysml-physical::model"; }
    }
    allocation a_e_qq1cr6gpq2w6_ef4bacef {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_qq1cr6gpq2w6_cc80201d {
        @Allocation { source = "e_qq1cr6gpq2w6"; target = "e_ztzrety0ycd5"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids::assign_ids"; }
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
    allocation a_e_qznbvcn4waeg_1b7790db {
        @Allocation { source = "e_qznbvcn4waeg"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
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
    allocation a_e_r5exyxqza1rs_0002c09a {
        @Allocation { source = "e_r5exyxqza1rs"; target = "e_4h8trcm7h2wh"; targetPath = "crates/sysml-core/src/edit/diagrams.rs"; targetSymbol = "crates::sysml-core::edit::diagrams::hash_text"; }
    }
    allocation a_e_r5exyxqza1rs_73452a63 {
        @Allocation { source = "e_r5exyxqza1rs"; target = "e_wgcd3pmhme89"; targetPath = "crates/sysml-core/src/edit/diagrams.rs"; targetSymbol = "crates::sysml-core::edit::diagrams::source_of"; }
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
    allocation a_e_re0gshgx2t55_42ebe07f {
        @Allocation { source = "e_re0gshgx2t55"; target = "e_vkdg2j8j44ke"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#registerDiagramCommands"; }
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
    allocation a_e_rwvdw4xt4x69_3947484b {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_89h5s5tead5n"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::remove"; }
    }
    allocation a_e_rwvdw4xt4x69_0cad20bf {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_rwvdw4xt4x69_39cbc375 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_rwvdw4xt4x69_b4c12a11 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_a5ap2j6g30mg"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::init"; }
    }
    allocation a_e_rwvdw4xt4x69_acf5c1da {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_b303hkc082g8"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::write_lock"; }
    }
    allocation a_e_rwvdw4xt4x69_aa6cd12f {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_htszsgz64kjb"; targetPath = "crates/sysml-core/src/resolver.rs"; targetSymbol = "crates::sysml-core::resolver::resolve_dependencies"; }
    }
    allocation a_e_rwvdw4xt4x69_dd2705da {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_jqq78weksmja"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::lock_from_resolution"; }
    }
    allocation a_e_rwvdw4xt4x69_ae7d4e2c {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_mdesjn9rnwpp"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest::parse_manifest"; }
    }
    allocation a_e_rwvdw4xt4x69_77ff9f12 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_ne0vmkmed3xv"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::add"; }
    }
    allocation a_e_rwvdw4xt4x69_154babf8 {
        @Allocation { source = "e_rwvdw4xt4x69"; target = "e_qb7pwdz63bve"; targetPath = "src/client/project-commands.ts"; targetSymbol = "src/client/project-commands"; }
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
    allocation a_e_s19p96dtf5tp_b1519226 {
        @Allocation { source = "e_s19p96dtf5tp"; target = "e_hggwkfbf89qn"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::write_all"; }
    }
    allocation a_e_s19p96dtf5tp_caa3782d {
        @Allocation { source = "e_s19p96dtf5tp"; target = "e_srvz2jwn9z2w"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::apply"; }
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
    allocation a_e_s55b424wzxtj_0eb832d2 {
        @Allocation { source = "e_s55b424wzxtj"; targetGlob = "src/{mcp-bridge,mcp/bridge-core,mcp/bridge-main}.ts"; }
    }
    allocation a_e_s55b424wzxtj_f08569f8 {
        @Allocation { source = "e_s55b424wzxtj"; target = "e_7cqr5vz7dbag"; targetPath = "src/mcp/discovery.ts"; targetSymbol = "src/mcp/discovery"; }
    }
    allocation a_e_s55b424wzxtj_cdcec2f8 {
        @Allocation { source = "e_s55b424wzxtj"; target = "e_bpcsttv86e66"; targetPath = "src/mcp/server-controller.ts"; targetSymbol = "src/mcp/server-controller"; }
    }
    allocation a_e_s55b424wzxtj_e4f516c0 {
        @Allocation { source = "e_s55b424wzxtj"; target = "e_rhnx7bsdtncy"; targetPath = "src/mcp/bridge-core.ts"; targetSymbol = "src/mcp/bridge-core"; }
    }
    allocation a_e_s55b424wzxtj_d2b1e408 {
        @Allocation { source = "e_s55b424wzxtj"; target = "e_xfyb956gyjms"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server"; }
    }
    allocation a_e_s55b424wzxtj_144b3e48 {
        @Allocation { source = "e_s55b424wzxtj"; target = "e_xp2y1fxjmv9z"; targetPath = "src/agent-integration.ts"; targetSymbol = "src/agent-integration"; }
    }
    allocation a_e_s5kpxm5xehzb_bba19540 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_2k0jwa4b0301"; targetPath = "src/client/disk-change-notice.ts"; targetSymbol = "src/client/disk-change-notice"; }
    }
    allocation a_e_s5kpxm5xehzb_449d54ef {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_s5kpxm5xehzb_6a856469 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_s5kpxm5xehzb_3483ad36 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_cwrjc61919v7"; targetPath = "src/client/documents-index.ts"; targetSymbol = "src/client/documents-index"; }
    }
    allocation a_e_s5kpxm5xehzb_2aea4a36 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_m2cf0j228hh1"; targetPath = "src/client/sync-open-documents.ts"; targetSymbol = "src/client/sync-open-documents"; }
    }
    allocation a_e_s5kpxm5xehzb_83c058c2 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_s5kpxm5xehzb_ed1dd434 {
        @Allocation { source = "e_s5kpxm5xehzb"; target = "e_wkgtg5ej9key"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
    }
    allocation a_e_s9pafvmgcc2t_c179b56a {
        @Allocation { source = "e_s9pafvmgcc2t"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_sbpxb50zdber_991d4020 {
        @Allocation { source = "e_sbpxb50zdber"; targetGlob = "crates/sysml-physical/src/{run,tools,init}.rs"; }
    }
    allocation a_e_sc0kxvr1yyyq_a74eae18 {
        @Allocation { source = "e_sc0kxvr1yyyq"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_scf5wryqjjmt_4b267ce8 {
        @Allocation { source = "e_scf5wryqjjmt"; target = "e_1r5jxt9kbn1y"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::package_hash"; }
    }
    allocation a_e_scks73827wad_95f2e2b0 {
        @Allocation { source = "e_scks73827wad"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_sd4vb8hm96es_cbe7ce16 {
        @Allocation { source = "e_sd4vb8hm96es"; target = "e_wn6s0xvm7p6q"; targetPath = "src/webview/viewer/details.ts"; targetSymbol = "src/webview/viewer/details"; }
    }
    allocation a_e_sd8k8bgnhhdq_e4133015 {
        @Allocation { source = "e_sd8k8bgnhhdq"; target = "e_z75z30hm6may"; targetPath = "crates/sysml-cli/src/project_cmd.rs"; targetSymbol = "crates::sysml-cli::project_cmd::export"; }
    }
    allocation a_e_sdtbhm6jdc3x_927ec3ec {
        @Allocation { source = "e_sdtbhm6jdc3x"; target = "e_0e32vp0b439k"; targetPath = "src/extension.ts"; targetSymbol = "src/extension"; }
    }
    allocation a_e_sf805em8je27_4197b84d {
        @Allocation { source = "e_sf805em8je27"; targetGlob = "src/agent-tools/{index,schema}.ts"; }
    }
    allocation a_e_sf805em8je27_c179b56a {
        @Allocation { source = "e_sf805em8je27"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_sf805em8je27_95f2e2b0 {
        @Allocation { source = "e_sf805em8je27"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_sf805em8je27_203a4f55 {
        @Allocation { source = "e_sf805em8je27"; target = "e_dbakc8r1d3g5"; targetPath = "src/agent-tools/ui-support.ts"; targetSymbol = "src/agent-tools/ui-support#gateFor"; }
    }
    allocation a_e_sf805em8je27_7c234a96 {
        @Allocation { source = "e_sf805em8je27"; target = "e_ecyrwz7k63w7"; targetPath = "src/diagram/gesture-drop.ts"; targetSymbol = "src/diagram/gesture-drop"; }
    }
    allocation a_e_sf805em8je27_642870e0 {
        @Allocation { source = "e_sf805em8je27"; target = "e_eef9hd0301xr"; targetPath = "src/agent-ui-driver.ts"; targetSymbol = "src/agent-ui-driver"; }
    }
    allocation a_e_sf805em8je27_7d566b92 {
        @Allocation { source = "e_sf805em8je27"; target = "e_rcbqn2ecm2tt"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools#gateReason"; }
    }
    allocation a_e_sf805em8je27_d2b1e408 {
        @Allocation { source = "e_sf805em8je27"; target = "e_xfyb956gyjms"; targetPath = "src/mcp/server.ts"; targetSymbol = "src/mcp/server"; }
    }
    allocation a_e_sgw6wagtmpwt_a74eae18 {
        @Allocation { source = "e_sgw6wagtmpwt"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_sh6vb10aate1_203a4f55 {
        @Allocation { source = "e_sh6vb10aate1"; target = "e_dbakc8r1d3g5"; targetPath = "src/agent-tools/ui-support.ts"; targetSymbol = "src/agent-tools/ui-support#gateFor"; }
    }
    allocation a_e_sh6vb10aate1_7d566b92 {
        @Allocation { source = "e_sh6vb10aate1"; target = "e_rcbqn2ecm2tt"; targetPath = "src/agent-tools/ui-tools.ts"; targetSymbol = "src/agent-tools/ui-tools#gateReason"; }
    }
    allocation a_e_shstqk4e2xtw_af51c073 {
        @Allocation { source = "e_shstqk4e2xtw"; target = "e_awj7b3t4nqnq"; targetPath = ".github/workflows/deploy-branch-only.yml"; targetSymbol = ".github/workflows/deploy-branch-only.yml"; }
    }
    allocation a_e_sjgjdfngkn71_948e1892 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_2991dxc2ntvn"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_set_transition"; }
    }
    allocation a_e_sjgjdfngkn71_997f018a {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_3cegfnbtjj27"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_sjgjdfngkn71_08d39486 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_sjgjdfngkn71_d0938b61 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_sjgjdfngkn71_dc230987 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_d8zh623xdama"; targetPath = "src/shared/model/behavior.ts"; targetSymbol = "src/shared/model/behavior#analyze"; }
    }
    allocation a_e_sjgjdfngkn71_a5c732b0 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_sjgjdfngkn71_d3261c78 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_g9kmfa9v9cd5"; targetPath = "src/webview/diagram/loops.ts"; targetSymbol = "src/webview/diagram/loops"; }
    }
    allocation a_e_sjgjdfngkn71_f5717984 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_sjgjdfngkn71_95a615c6 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_sjgjdfngkn71_efccd65f {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_sjgjdfngkn71_bc0170fa {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_p1m3aewzeg07"; targetPath = "src/shared/model/behavior.ts"; targetSymbol = "src/shared/model/behavior#interactionOf"; }
    }
    allocation a_e_sjgjdfngkn71_8c0c9857 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_pep76js4pyad"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_add_transition"; }
    }
    allocation a_e_sjgjdfngkn71_5386177e {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
    }
    allocation a_e_sjgjdfngkn71_c7655231 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_t33q798zxmt2"; targetPath = "src/shared/model/behavior.ts"; targetSymbol = "src/shared/model/behavior#stateActions"; }
    }
    allocation a_e_sjgjdfngkn71_9a167860 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_sjgjdfngkn71_f9045db8 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_w53a24hgb21p"; targetPath = "src/webview/diagram/connect.ts"; targetSymbol = "src/webview/diagram/connect"; }
    }
    allocation a_e_sjgjdfngkn71_9031b374 {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_sjgjdfngkn71_4b4a6d3d {
        @Allocation { source = "e_sjgjdfngkn71"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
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
    allocation a_e_spyp1f7texr3_97225164 {
        @Allocation { source = "e_spyp1f7texr3"; target = "e_dfp7an5f6m1r"; targetPath = "src/diagram/agent-service.ts"; targetSymbol = "src/diagram/agent-service"; }
    }
    allocation a_e_spyp1f7texr3_77ee9f20 {
        @Allocation { source = "e_spyp1f7texr3"; target = "e_yp5vhbensv50"; targetPath = "src/diagram/agent-guards.ts"; targetSymbol = "src/diagram/agent-guards"; }
    }
    allocation a_e_sr8p7a6df02q_36f688bd {
        @Allocation { source = "e_sr8p7a6df02q"; target = "e_xnnf6afghpk1"; targetPath = "crates/sysml-core/src/resolve.rs"; targetSymbol = "crates::sysml-core::resolve"; }
    }
    allocation a_e_ss71ag0cdk4f_ef4bacef {
        @Allocation { source = "e_ss71ag0cdk4f"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_ssrp70p82a1h_64334108 {
        @Allocation { source = "e_ssrp70p82a1h"; target = "e_q4jf5myhm8rw"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#addToActiveDiagram"; }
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
    allocation a_e_svemp6dsgm52_06bbf14a {
        @Allocation { source = "e_svemp6dsgm52"; target = "e_kphh2p4yht02"; targetPath = "crates/sysml-physical/src/config.rs"; targetSymbol = "crates::sysml-physical::config::parse_physical"; }
    }
    allocation a_e_svphq0vhvw3f_aa52ffa0 {
        @Allocation { source = "e_svphq0vhvw3f"; target = "e_jnweyka1zgqk"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands"; }
    }
    allocation a_e_swcetpnjzahj_44600128 {
        @Allocation { source = "e_swcetpnjzahj"; targetGlob = "crates/sysml-core/src/tools/{requirements_model,requirements_tools,planning_values}.rs"; }
    }
    allocation a_e_swpsprpfntd5_e783acca {
        @Allocation { source = "e_swpsprpfntd5"; target = "e_z5b8qtemb35g"; targetPath = "scripts/gallery-viewer.ts"; targetSymbol = "scripts/gallery-viewer"; }
    }
    allocation a_e_swthm5envszt_b53a3010 {
        @Allocation { source = "e_swthm5envszt"; target = "e_na3q9wezygfk"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout#layoutDiagram"; }
    }
    allocation a_e_swthm5envszt_38e4a820 {
        @Allocation { source = "e_swthm5envszt"; target = "e_sptj43qhztsj"; targetPath = "src/webview/diagram/layout.ts"; targetSymbol = "src/webview/diagram/layout"; }
    }
    allocation a_e_sxxsz1c0w18h_a74eae18 {
        @Allocation { source = "e_sxxsz1c0w18h"; target = "e_jps28p3b4p0d"; targetPath = "crates/sysml-core/src/tools/diagram_tools.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools"; }
    }
    allocation a_e_synd9h6atq9e_88b85041 {
        @Allocation { source = "e_synd9h6atq9e"; target = "e_0yhf3p7923jz"; targetPath = "src/webview/diagram/keep-routes.ts"; targetSymbol = "src/webview/diagram/keep-routes#carryRoute"; }
    }
    allocation a_e_synd9h6atq9e_c71763ec {
        @Allocation { source = "e_synd9h6atq9e"; target = "e_az2a09r5ew5j"; targetPath = "src/webview/diagram/auto-layout.ts"; targetSymbol = "src/webview/diagram/auto-layout"; }
    }
    allocation a_e_synd9h6atq9e_3aa78806 {
        @Allocation { source = "e_synd9h6atq9e"; target = "e_d3nqqv71ycn2"; targetPath = "src/webview/diagram/keep-routes.ts"; targetSymbol = "src/webview/diagram/keep-routes#keepRoutes"; }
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
    allocation a_e_t2qzykdqcm0v_0b7153fa {
        @Allocation { source = "e_t2qzykdqcm0v"; target = "e_1b0ew9tqmxjf"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#createAndOpen"; }
    }
    allocation a_e_t2qzykdqcm0v_a674e126 {
        @Allocation { source = "e_t2qzykdqcm0v"; target = "e_bwxv6p6v44sv"; targetPath = "src/diagram/commands.ts"; targetSymbol = "src/diagram/commands#newDiagram"; }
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
    allocation a_e_t68apahf5qs0_23e3b6b6 {
        @Allocation { source = "e_t68apahf5qs0"; target = "e_a0rgnvsr5mjr"; targetPath = "src/diagram/row-address.ts"; targetSymbol = "src/diagram/row-address#elementOfRowAddress"; }
    }
    allocation a_e_t68apahf5qs0_0d99cf61 {
        @Allocation { source = "e_t68apahf5qs0"; target = "e_mdv1z8smravt"; targetPath = "src/diagram/row-address.ts"; targetSymbol = "src/diagram/row-address#rowAddress"; }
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
    allocation a_e_tc7nyqx4dwy8_f4f30495 {
        @Allocation { source = "e_tc7nyqx4dwy8"; target = "e_bnn57xty9ea5"; targetPath = "crates/sysml-physical/src/alloc.rs"; targetSymbol = "crates::sysml-physical::alloc"; }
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
    allocation a_e_v09d81qyfcxr_449d54ef {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_v09d81qyfcxr_96de415a {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_9wvfxewnp39j"; targetPath = "src/dodaf/commands.ts"; targetSymbol = "src/dodaf/commands"; }
    }
    allocation a_e_v09d81qyfcxr_6a856469 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_v09d81qyfcxr_3483ad36 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_cwrjc61919v7"; targetPath = "src/client/documents-index.ts"; targetSymbol = "src/client/documents-index"; }
    }
    allocation a_e_v09d81qyfcxr_83c058c2 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_v09d81qyfcxr_ed1dd434 {
        @Allocation { source = "e_v09d81qyfcxr"; target = "e_wkgtg5ej9key"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
    }
    allocation a_e_v0bkxxsg38pr_c5276123 {
        @Allocation { source = "e_v0bkxxsg38pr"; targetGlob = "scripts/{gallery-build,gallery-lib}.ts"; }
    }
    allocation a_e_v0bkxxsg38pr_47f39bb3 {
        @Allocation { source = "e_v0bkxxsg38pr"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_v0fxynwn05yd_47f39bb3 {
        @Allocation { source = "e_v0fxynwn05yd"; target = "e_9qtwspjv3tsx"; targetPath = ".github/workflows/release.yml"; targetSymbol = ".github/workflows/release.yml"; }
    }
    allocation a_e_v0hvamsh0akm_983121b4 {
        @Allocation { source = "e_v0hvamsh0akm"; target = "e_59wh1k8zj0f5"; targetPath = "src/diagram/lanes.ts"; targetSymbol = "src/diagram/lanes"; }
    }
    allocation a_e_v0sjhwts5whs_449d54ef {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_v0sjhwts5whs_6a856469 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_v0sjhwts5whs_3483ad36 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_cwrjc61919v7"; targetPath = "src/client/documents-index.ts"; targetSymbol = "src/client/documents-index"; }
    }
    allocation a_e_v0sjhwts5whs_83c058c2 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_v0sjhwts5whs_1b7790db {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_sv4apsg7yx71"; targetPath = "src/client/index.ts"; targetSymbol = "src/client"; }
    }
    allocation a_e_v0sjhwts5whs_ed1dd434 {
        @Allocation { source = "e_v0sjhwts5whs"; target = "e_wkgtg5ej9key"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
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
    allocation a_e_v6qs4nnzgwhh_0cad20bf {
        @Allocation { source = "e_v6qs4nnzgwhh"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_v6qs4nnzgwhh_39cbc375 {
        @Allocation { source = "e_v6qs4nnzgwhh"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_v6qs4nnzgwhh_f4f30495 {
        @Allocation { source = "e_v6qs4nnzgwhh"; target = "e_bnn57xty9ea5"; targetPath = "crates/sysml-physical/src/alloc.rs"; targetSymbol = "crates::sysml-physical::alloc"; }
    }
    allocation a_e_v6qs4nnzgwhh_0d7e71b6 {
        @Allocation { source = "e_v6qs4nnzgwhh"; target = "e_kzb9znxfr01e"; targetPath = "crates/sysml-core/src/ids/reconcile.rs"; targetSymbol = "crates::sysml-core::ids::reconcile"; }
    }
    allocation a_e_v6qs4nnzgwhh_8985bfba {
        @Allocation { source = "e_v6qs4nnzgwhh"; target = "e_msx6q6dqp248"; targetPath = "crates/sysml-physical/src/allocate.rs"; targetSymbol = "crates::sysml-physical::allocate::allocate"; }
    }
    allocation a_e_v6qs4nnzgwhh_89f81d67 {
        @Allocation { source = "e_v6qs4nnzgwhh"; target = "e_pq4pfcnj17g2"; targetPath = "crates/sysml-physical/src/allocate.rs"; targetSymbol = "crates::sysml-physical::allocate::parse_batch"; }
    }
    allocation a_e_v6qs4nnzgwhh_ef4bacef {
        @Allocation { source = "e_v6qs4nnzgwhh"; target = "e_qtfabnwc4fv4"; targetPath = "crates/sysml-cli/src/physical_cmd.rs"; targetSymbol = "crates::sysml-cli::physical_cmd"; }
    }
    allocation a_e_v6ykt9093ae0_7507d012 {
        @Allocation { source = "e_v6ykt9093ae0"; target = "e_0jcawtby7qd9"; targetPath = "src/diagram/layout-routes.ts"; targetSymbol = "src/diagram/layout-routes#routesSaid"; }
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
    allocation a_e_vdrg1cpyaq0w_5b9df767 {
        @Allocation { source = "e_vdrg1cpyaq0w"; target = "e_9355h3j91n2p"; targetPath = "crates/sysml-core/src/edit/duplicate.rs"; targetSymbol = "crates::sysml-core::edit::duplicate::plan_duplicate"; }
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
    allocation a_e_vr6h8yzgqvqs_183f3f04 {
        @Allocation { source = "e_vr6h8yzgqvqs"; target = "e_5wvd9xbxqdqv"; targetPath = "crates/sysml-core/src/edit/delete_impact.rs"; targetSymbol = "crates::sysml-core::edit::delete_impact::format_delete_impact"; }
    }
    allocation a_e_vr6h8yzgqvqs_847cd57c {
        @Allocation { source = "e_vr6h8yzgqvqs"; target = "e_985m77414p77"; targetPath = "crates/sysml-core/src/edit/delete_impact.rs"; targetSymbol = "crates::sysml-core::edit::delete_impact::plan_delete_impact"; }
    }
    allocation a_e_vsja0n2kvtga_85ebc7ce {
        @Allocation { source = "e_vsja0n2kvtga"; target = "e_cncw92xtgzkd"; targetPath = "crates/sysml-core/src/edit/tagging.rs"; targetSymbol = "crates::sysml-core::edit::tagging::plan_remove_metadata"; }
    }
    allocation a_e_vsja0n2kvtga_38d6999f {
        @Allocation { source = "e_vsja0n2kvtga"; target = "e_dfbt0paxj49f"; targetPath = "crates/sysml-core/src/edit/tagging.rs"; targetSymbol = "crates::sysml-core::edit::tagging::plan_add_metadata"; }
    }
    allocation a_e_vsja0n2kvtga_06625094 {
        @Allocation { source = "e_vsja0n2kvtga"; target = "e_rt47bhe6q786"; targetPath = "crates/sysml-core/src/edit/tagging.rs"; targetSymbol = "crates::sysml-core::edit::tagging::plan_set_value"; }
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
    allocation a_e_vvfpf4z7q98n_144b3e48 {
        @Allocation { source = "e_vvfpf4z7q98n"; target = "e_xp2y1fxjmv9z"; targetPath = "src/agent-integration.ts"; targetSymbol = "src/agent-integration"; }
    }
    allocation a_e_vwkpgexjh9dg_b4297a21 {
        @Allocation { source = "e_vwkpgexjh9dg"; target = "e_686r68g5pxcg"; targetPath = "crates/sysml-core/src/inlay.rs"; targetSymbol = "crates::sysml-core::inlay::inlay_hints"; }
    }
    allocation a_e_vwy0cxwnr7w0_b4a367ac {
        @Allocation { source = "e_vwy0cxwnr7w0"; target = "e_6s2v8vz1jxx8"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::validate_without"; }
    }
    allocation a_e_vwy0cxwnr7w0_b3c4a9cf {
        @Allocation { source = "e_vwy0cxwnr7w0"; target = "e_wz5r4vecnkmq"; targetPath = "crates/sysml-core/src/model_api.rs"; targetSymbol = "crates::sysml-core::model_api::validate"; }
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
    allocation a_e_w84pcx915whn_1cd92644 {
        @Allocation { source = "e_w84pcx915whn"; target = "e_wk23vwnwps8m"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd::run"; }
    }
    allocation a_e_w85h83wdss6r_22ec104d {
        @Allocation { source = "e_w85h83wdss6r"; target = "e_e5d97e24dx6g"; targetPath = "crates/sysml-core/src/apply.rs"; targetSymbol = "crates::sysml-core::apply"; }
    }
    allocation a_e_wcmjw6qejpyx_ede49c6b {
        @Allocation { source = "e_wcmjw6qejpyx"; target = "e_jby78z3qa9a0"; targetPath = ".github/workflows/ci.yml"; targetSymbol = ".github/workflows/ci.yml"; }
    }
    allocation a_e_wentfwh3p9s1_7cea2ef0 {
        @Allocation { source = "e_wentfwh3p9s1"; target = "e_77tv55q996cp"; targetPath = "crates/sysml-core/src/edit/export_package.rs"; targetSymbol = "crates::sysml-core::edit::export_package::plan_import_package"; }
    }
    allocation a_e_wentfwh3p9s1_8ae44863 {
        @Allocation { source = "e_wentfwh3p9s1"; target = "e_vt2cvahts974"; targetPath = "crates/sysml-core/src/edit/export_package.rs"; targetSymbol = "crates::sysml-core::edit::export_package::plan_export_package"; }
    }
    allocation a_e_wg525de9v5s0_052f4c6c {
        @Allocation { source = "e_wg525de9v5s0"; target = "e_23x77bm9pd55"; targetPath = "crates/sysml-core/src/edit/find_replace.rs"; targetSymbol = "crates::sysml-core::edit::find_replace::plan_find_replace"; }
    }
    allocation a_e_wg525de9v5s0_36cc9660 {
        @Allocation { source = "e_wg525de9v5s0"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_wg525de9v5s0_d0938b61 {
        @Allocation { source = "e_wg525de9v5s0"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_wg525de9v5s0_a5c732b0 {
        @Allocation { source = "e_wg525de9v5s0"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_wg525de9v5s0_f1e6a419 {
        @Allocation { source = "e_wg525de9v5s0"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
    }
    allocation a_e_wg525de9v5s0_f5717984 {
        @Allocation { source = "e_wg525de9v5s0"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_wg525de9v5s0_e4f73650 {
        @Allocation { source = "e_wg525de9v5s0"; target = "e_nxztt0xbm98q"; targetPath = "src/model-service/commands.ts"; targetSymbol = "src/model-service/commands"; }
    }
    allocation a_e_wg525de9v5s0_5386177e {
        @Allocation { source = "e_wg525de9v5s0"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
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
    allocation a_e_wpds666380r9_84180b7d {
        @Allocation { source = "e_wpds666380r9"; target = "e_86shkwzpq438"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check"; }
    }
    allocation a_e_wpds666380r9_60404c7f {
        @Allocation { source = "e_wpds666380r9"; target = "e_e7cpwm8vq8bs"; targetPath = "crates/sysml-physical/src/run.rs"; targetSymbol = "crates::sysml-physical::run::check_dir"; }
    }
    allocation a_e_wpds666380r9_f93634ff {
        @Allocation { source = "e_wpds666380r9"; target = "e_y3vdwycecnbd"; targetPath = "crates/sysml-physical/src/check.rs"; targetSymbol = "crates::sysml-physical::check::check"; }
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
    allocation a_e_wsecsan239pb_5fef8f30 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_2j20cjbh0zbz"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider#keepSelectionAcrossRefresh"; }
    }
    allocation a_e_wsecsan239pb_449d54ef {
        @Allocation { source = "e_wsecsan239pb"; target = "e_30fhcvm6pgme"; targetPath = "crates/sysml-core/src/engine.rs"; targetSymbol = "crates::sysml-core::engine"; }
    }
    allocation a_e_wsecsan239pb_7b3dd0ce {
        @Allocation { source = "e_wsecsan239pb"; target = "e_38jt2d0kgder"; targetPath = "src/tree/tree-provider.ts"; targetSymbol = "src/tree/tree-provider"; }
    }
    allocation a_e_wsecsan239pb_53b1d7a8 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_5zcf2qgkx3zh"; targetPath = "src/tree/hold-selection.ts"; targetSymbol = "src/tree/hold-selection"; }
    }
    allocation a_e_wsecsan239pb_6a856469 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_9zzb3wxzgtfq"; targetPath = "crates/sysml-core/src/workspace.rs"; targetSymbol = "crates::sysml-core::workspace"; }
    }
    allocation a_e_wsecsan239pb_3483ad36 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_cwrjc61919v7"; targetPath = "src/client/documents-index.ts"; targetSymbol = "src/client/documents-index"; }
    }
    allocation a_e_wsecsan239pb_83c058c2 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_n6tbjff6317r"; targetPath = "crates/sysml-ls/src/lib.rs"; targetSymbol = "crates::sysml-ls"; }
    }
    allocation a_e_wsecsan239pb_f2bb351c {
        @Allocation { source = "e_wsecsan239pb"; target = "e_q39mg5xmnfdx"; targetPath = "src/tree/rescan-scheduler.ts"; targetSymbol = "src/tree/rescan-scheduler"; }
    }
    allocation a_e_wsecsan239pb_ed1dd434 {
        @Allocation { source = "e_wsecsan239pb"; target = "e_wkgtg5ej9key"; targetPath = "src/client/server-index.ts"; targetSymbol = "src/client/server-index"; }
    }
    allocation a_e_wtkp70j1n406_afa47e79 {
        @Allocation { source = "e_wtkp70j1n406"; target = "e_hem6r7ftpa5q"; targetPath = "crates/sysml-ls/src/format.rs"; targetSymbol = "crates::sysml-ls::format"; }
    }
    allocation a_e_wv97vn9mcj5t_ddc92be2 {
        @Allocation { source = "e_wv97vn9mcj5t"; target = "e_ntccj6zppjp4"; targetPath = "src/diagram/describe.ts"; targetSymbol = "src/diagram/describe"; }
    }
    allocation a_e_ww39fgcdzqnh_efccd65f {
        @Allocation { source = "e_ww39fgcdzqnh"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_ww39fgcdzqnh_9031b374 {
        @Allocation { source = "e_ww39fgcdzqnh"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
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
    allocation a_e_x343q64gmhgg_27fe84aa {
        @Allocation { source = "e_x343q64gmhgg"; target = "e_aqthcx47jj6f"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::apply_ops_once"; }
    }
    allocation a_e_x343q64gmhgg_212b0375 {
        @Allocation { source = "e_x343q64gmhgg"; target = "e_jyw2mc7w83by"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::unsaved_once"; }
    }
    allocation a_e_x343q64gmhgg_6fba8cb1 {
        @Allocation { source = "e_x343q64gmhgg"; target = "e_s13tdzp2hkfm"; targetPath = "crates/sysml-cli/src/mcp.rs"; targetSymbol = "crates::sysml-cli::mcp::call_once"; }
    }
    allocation a_e_x3t74n10vbbn_a38e6fa1 {
        @Allocation { source = "e_x3t74n10vbbn"; target = "e_r733yrwgmzmb"; targetPath = "src/webview/requirements/doc-menu.ts"; targetSymbol = "src/webview/requirements/doc-menu#statusClass"; }
    }
    allocation a_e_x3t74n10vbbn_c88e4680 {
        @Allocation { source = "e_x3t74n10vbbn"; target = "e_xnk0vbbgfrh7"; targetPath = "src/webview/requirements/main.ts"; targetSymbol = "src/webview/requirements/main"; }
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
    allocation a_e_xetdh2htn938_0cad20bf {
        @Allocation { source = "e_xetdh2htn938"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_xetdh2htn938_0615409d {
        @Allocation { source = "e_xetdh2htn938"; target = "e_96xm2w1teenj"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check::check_project"; }
    }
    allocation a_e_xetdh2htn938_39cbc375 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_xetdh2htn938_29d1a6ae {
        @Allocation { source = "e_xetdh2htn938"; target = "e_dw093bgkp3xb"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::save_sidecar"; }
    }
    allocation a_e_xetdh2htn938_a940342b {
        @Allocation { source = "e_xetdh2htn938"; target = "e_fxxwjaj59psf"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::load"; }
    }
    allocation a_e_xetdh2htn938_67d8f42a {
        @Allocation { source = "e_xetdh2htn938"; target = "e_gby9aaxhkarz"; targetPath = "crates/sysml-core/src/check.rs"; targetSymbol = "crates::sysml-core::check::format_drift"; }
    }
    allocation a_e_xetdh2htn938_c49636c9 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_hftn95r5mbd9"; targetPath = "crates/sysml-cli/src/check_cmd.rs"; targetSymbol = "crates::sysml-cli::check_cmd"; }
    }
    allocation a_e_xetdh2htn938_33975e8c {
        @Allocation { source = "e_xetdh2htn938"; target = "e_hnb3fcfs9f5y"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands::project_hint"; }
    }
    allocation a_e_xetdh2htn938_1395fe3c {
        @Allocation { source = "e_xetdh2htn938"; target = "e_j80ha810zbnf"; targetPath = "crates/sysml-core/src/ids/sidecar.rs"; targetSymbol = "crates::sysml-core::ids::sidecar"; }
    }
    allocation a_e_xetdh2htn938_6974fa14 {
        @Allocation { source = "e_xetdh2htn938"; target = "e_nknmwt1qyxhc"; targetPath = "crates/sysml-cli/src/headless.rs"; targetSymbol = "crates::sysml-cli::headless::load_with"; }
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
    allocation a_e_xh5mwafq7vw1_08d39486 {
        @Allocation { source = "e_xh5mwafq7vw1"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_xh5mwafq7vw1_9a167860 {
        @Allocation { source = "e_xh5mwafq7vw1"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_xh5mwafq7vw1_4b4a6d3d {
        @Allocation { source = "e_xh5mwafq7vw1"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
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
    allocation a_e_xsbp28r70a96_fd190428 {
        @Allocation { source = "e_xsbp28r70a96"; target = "e_nfgw1bpt7q39"; targetPath = "crates/sysml-core/src/tools/diagram_tools/list.rs"; targetSymbol = "crates::sysml-core::tools::diagram_tools::list::list_init"; }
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
    allocation a_e_y3pkan009pxv_366878d2 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_08wk5prevjq7"; targetPath = "src/dodaf/command-flow.ts"; targetSymbol = "src/dodaf/command-flow"; }
    }
    allocation a_e_y3pkan009pxv_95f2e2b0 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_4m8w51c23q1w"; targetPath = "src/client/tool-routing.ts"; targetSymbol = "src/client/tool-routing"; }
    }
    allocation a_e_y3pkan009pxv_96de415a {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_9wvfxewnp39j"; targetPath = "src/dodaf/commands.ts"; targetSymbol = "src/dodaf/commands"; }
    }
    allocation a_e_y3pkan009pxv_eeeeec74 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_d9a4b1j89t04"; targetPath = "src/diagram/agent/diagram-tools.ts"; targetSymbol = "src/diagram/agent/diagram-tools"; }
    }
    allocation a_e_y3pkan009pxv_97225164 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_dfp7an5f6m1r"; targetPath = "src/diagram/agent-service.ts"; targetSymbol = "src/diagram/agent-service"; }
    }
    allocation a_e_y3pkan009pxv_eacce720 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_hm23149bgv2n"; targetPath = "src/dodaf/plan.ts"; targetSymbol = "src/dodaf/plan"; }
    }
    allocation a_e_y3pkan009pxv_7ad0106b {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_kwqwcznh73fe"; targetPath = "src/dodaf/generate.ts"; targetSymbol = "src/dodaf/generate#generateDocument"; }
    }
    allocation a_e_y3pkan009pxv_9aeebe2c {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_y7ec3vm4ja81"; targetPath = "src/dodaf/dodaf-tools.ts"; targetSymbol = "src/dodaf/dodaf-tools"; }
    }
    allocation a_e_y3pkan009pxv_77ee9f20 {
        @Allocation { source = "e_y3pkan009pxv"; target = "e_yp5vhbensv50"; targetPath = "src/diagram/agent-guards.ts"; targetSymbol = "src/diagram/agent-guards"; }
    }
    allocation a_e_y47ngbdhx1tz_9340cdc9 {
        @Allocation { source = "e_y47ngbdhx1tz"; target = "e_1bty8a1z1v5k"; targetPath = "crates/sysml-core/src/parser/grammar/names.rs"; targetSymbol = "crates::sysml-core::parser::grammar::names"; }
    }
    allocation a_e_y47ngbdhx1tz_ca33f90b {
        @Allocation { source = "e_y47ngbdhx1tz"; target = "e_agstn8pt3ay1"; targetPath = "crates/sysml-core/src/parser/grammar/expressions.rs"; targetSymbol = "crates::sysml-core::parser::grammar::expressions"; }
    }
    allocation a_e_y47ngbdhx1tz_9673447f {
        @Allocation { source = "e_y47ngbdhx1tz"; target = "e_anfdnpyanvk5"; targetPath = "crates/sysml-core/src/parser/grammar/mod.rs"; targetSymbol = "crates::sysml-core::parser::grammar"; }
    }
    allocation a_e_y47ngbdhx1tz_f4b72a53 {
        @Allocation { source = "e_y47ngbdhx1tz"; target = "e_jcay6s7atmwa"; targetPath = "crates/sysml-core/src/parser/grammar/behavior.rs"; targetSymbol = "crates::sysml-core::parser::grammar::behavior"; }
    }
    allocation a_e_y47ngbdhx1tz_164004ff {
        @Allocation { source = "e_y47ngbdhx1tz"; target = "e_n5nw47fh1xs1"; targetPath = "crates/sysml-core/src/parser/grammar/declarations.rs"; targetSymbol = "crates::sysml-core::parser::grammar::declarations"; }
    }
    allocation a_e_y47ngbdhx1tz_6853dd40 {
        @Allocation { source = "e_y47ngbdhx1tz"; target = "e_nm19nmjgdw1n"; targetPath = "crates/sysml-core/src/parser/mod.rs"; targetSymbol = "crates::sysml-core::parser::parse_with"; }
    }
    allocation a_e_y47ngbdhx1tz_17b7e5ab {
        @Allocation { source = "e_y47ngbdhx1tz"; target = "e_ryqzkay5hv9c"; targetPath = "crates/sysml-core/src/parser/grammar/members.rs"; targetSymbol = "crates::sysml-core::parser::grammar::members"; }
    }
    allocation a_e_y47ngbdhx1tz_79cd8d87 {
        @Allocation { source = "e_y47ngbdhx1tz"; target = "e_wy3s85yqpn54"; targetPath = "crates/sysml-core/src/parser/grammar/requirements.rs"; targetSymbol = "crates::sysml-core::parser::grammar::requirements"; }
    }
    allocation a_e_y4b1xsnhvtdc_e2ce73b0 {
        @Allocation { source = "e_y4b1xsnhvtdc"; target = "e_w1bk5an5xy8s"; targetPath = "src/webview/viewer/levels.ts"; targetSymbol = "src/webview/viewer/levels"; }
    }
    allocation a_e_y5h47rnbzfw8_8985bfba {
        @Allocation { source = "e_y5h47rnbzfw8"; target = "e_msx6q6dqp248"; targetPath = "crates/sysml-physical/src/allocate.rs"; targetSymbol = "crates::sysml-physical::allocate::allocate"; }
    }
    allocation a_e_y5h47rnbzfw8_89f81d67 {
        @Allocation { source = "e_y5h47rnbzfw8"; target = "e_pq4pfcnj17g2"; targetPath = "crates/sysml-physical/src/allocate.rs"; targetSymbol = "crates::sysml-physical::allocate::parse_batch"; }
    }
    allocation a_e_y5yp7dw6zvek_29690de8 {
        @Allocation { source = "e_y5yp7dw6zvek"; target = "e_ez79gcec7ard"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_add_state_action"; }
    }
    allocation a_e_y5yp7dw6zvek_c7b50101 {
        @Allocation { source = "e_y5yp7dw6zvek"; target = "e_kr434j99qhve"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_remove_state_action"; }
    }
    allocation a_e_y5yp7dw6zvek_70e98959 {
        @Allocation { source = "e_y5yp7dw6zvek"; target = "e_t7eeym6aytqr"; targetPath = "crates/sysml-core/src/edit/behavior.rs"; targetSymbol = "crates::sysml-core::edit::behavior::plan_set_state_action"; }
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
    allocation a_e_ybw44vvyx4jg_052f4c6c {
        @Allocation { source = "e_ybw44vvyx4jg"; target = "e_23x77bm9pd55"; targetPath = "crates/sysml-core/src/edit/find_replace.rs"; targetSymbol = "crates::sysml-core::edit::find_replace::plan_find_replace"; }
    }
    allocation a_e_yf9ewxpz2b32_2aea4a36 {
        @Allocation { source = "e_yf9ewxpz2b32"; target = "e_m2cf0j228hh1"; targetPath = "src/client/sync-open-documents.ts"; targetSymbol = "src/client/sync-open-documents"; }
    }
    allocation a_e_yfsnk98t0q02_1422aa33 {
        @Allocation { source = "e_yfsnk98t0q02"; target = "e_ftajswzx90q3"; targetPath = "crates/sysml-core/src/lock.rs"; targetSymbol = "crates::sysml-core::lock::check_lock"; }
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
    allocation a_e_yn5vtzbjpn7s_b0ebeabe {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_yn5vtzbjpn7s_9e92b234 {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_gqt8zxwpq4qr"; targetPath = "src/webview/viewer/router.ts"; targetSymbol = "src/webview/viewer/router"; }
    }
    allocation a_e_yn5vtzbjpn7s_d59a003c {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_hfzkppyaq72r"; targetPath = "src/webview/viewer/load.ts"; targetSymbol = "src/webview/viewer/load"; }
    }
    allocation a_e_yn5vtzbjpn7s_2988658b {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_kf1v4ta82d5a"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg#buildSvg"; }
    }
    allocation a_e_yn5vtzbjpn7s_086946d0 {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_pm06v7skm882"; targetPath = "src/webview/viewer/select.ts"; targetSymbol = "src/webview/viewer/select"; }
    }
    allocation a_e_yn5vtzbjpn7s_e2ce73b0 {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_w1bk5an5xy8s"; targetPath = "src/webview/viewer/levels.ts"; targetSymbol = "src/webview/viewer/levels"; }
    }
    allocation a_e_yn5vtzbjpn7s_2343b9e4 {
        @Allocation { source = "e_yn5vtzbjpn7s"; target = "e_w7826w1jrc1d"; targetPath = "src/webview/viewer/main.ts"; targetSymbol = "src/webview/viewer/main"; }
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
    allocation a_e_zat5gpsfe8aj_441193f9 {
        @Allocation { source = "e_zat5gpsfe8aj"; target = "e_9jdag1y5jaqa"; targetPath = "crates/sysml-core/src/assist.rs"; targetSymbol = "crates::sysml-core::assist::hover"; }
    }
    allocation a_e_zatxjr5wek0b_ae7d4e2c {
        @Allocation { source = "e_zatxjr5wek0b"; target = "e_mdesjn9rnwpp"; targetPath = "crates/sysml-core/src/manifest.rs"; targetSymbol = "crates::sysml-core::manifest::parse_manifest"; }
    }
    allocation a_e_zbd2jebcp3vk_0cad20bf {
        @Allocation { source = "e_zbd2jebcp3vk"; target = "e_8jznp7etqyqk"; targetPath = "crates/sysml-cli/src/commands.rs"; targetSymbol = "crates::sysml-cli::commands"; }
    }
    allocation a_e_zbd2jebcp3vk_39cbc375 {
        @Allocation { source = "e_zbd2jebcp3vk"; target = "e_9xq7efgvxgra"; targetPath = "crates/sysml-cli/src/envelope.rs"; targetSymbol = "crates::sysml-cli::envelope::build"; }
    }
    allocation a_e_zbjftt5q1fsf_9cd1d656 {
        @Allocation { source = "e_zbjftt5q1fsf"; target = "e_2b48y8n9x201"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#performedSteps"; }
    }
    allocation a_e_zbjftt5q1fsf_5888fc34 {
        @Allocation { source = "e_zbjftt5q1fsf"; target = "e_bn1tk1trq7ns"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create"; }
    }
    allocation a_e_zbjftt5q1fsf_233a89ad {
        @Allocation { source = "e_zbjftt5q1fsf"; target = "e_cv9zgs6n4yqw"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#addElements"; }
    }
    allocation a_e_zbjftt5q1fsf_b5d32c9e {
        @Allocation { source = "e_zbjftt5q1fsf"; target = "e_t33a96t0vq7r"; targetPath = "src/diagram/create.ts"; targetSymbol = "src/diagram/create#createDiagram"; }
    }
    allocation a_e_zbsn5g8va908_c179b56a {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_08zj9qhpa1hg"; targetPath = "src/webview/diagram/main.ts"; targetSymbol = "src/webview/diagram/main"; }
    }
    allocation a_e_zbsn5g8va908_997f018a {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_3cegfnbtjj27"; targetPath = "src/diagram/planned-change.ts"; targetSymbol = "src/diagram/planned-change"; }
    }
    allocation a_e_zbsn5g8va908_36cc9660 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_4a1vss0te02w"; targetPath = "src/model-service/interactive.ts"; targetSymbol = "src/model-service/interactive"; }
    }
    allocation a_e_zbsn5g8va908_08d39486 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_4d2z0fzybxfy"; targetPath = "src/diagram/type-names.ts"; targetSymbol = "src/diagram/type-names"; }
    }
    allocation a_e_zbsn5g8va908_cf1b6cb4 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_724s1pt9h4wy"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit::plan_json"; }
    }
    allocation a_e_zbsn5g8va908_d0938b61 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_8w1w2qkckva0"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan"; }
    }
    allocation a_e_zbsn5g8va908_a5c732b0 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_e1dw1zxamv8b"; targetPath = "src/model-service/vscode-host.ts"; targetSymbol = "src/model-service/vscode-host"; }
    }
    allocation a_e_zbsn5g8va908_0f2384c0 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_evhd4zhqxfp1"; targetPath = "src/model-service/server-ops.ts"; targetSymbol = "src/model-service/server-ops"; }
    }
    allocation a_e_zbsn5g8va908_b0ebeabe {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_fx686z09tqbz"; targetPath = "src/webview/diagram/renderer.ts"; targetSymbol = "src/webview/diagram/renderer"; }
    }
    allocation a_e_zbsn5g8va908_f5717984 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_hzym9nrdjp4k"; targetPath = "src/model-service/service.ts"; targetSymbol = "src/model-service/service"; }
    }
    allocation a_e_zbsn5g8va908_95a615c6 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
    allocation a_e_zbsn5g8va908_2988658b {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_kf1v4ta82d5a"; targetPath = "src/webview/diagram/svg.ts"; targetSymbol = "src/webview/diagram/svg#buildSvg"; }
    }
    allocation a_e_zbsn5g8va908_efccd65f {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_kqzrdxane8ae"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#removeEntriesChange"; }
    }
    allocation a_e_zbsn5g8va908_b63625e6 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_pnffd3bc5am9"; targetPath = "crates/sysml-core/src/edit/mod.rs"; targetSymbol = "crates::sysml-core::edit"; }
    }
    allocation a_e_zbsn5g8va908_5386177e {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_qg70zmhzbkrt"; targetPath = "crates/sysml-ls/src/plan.rs"; targetSymbol = "crates::sysml-ls::plan::ts_plan"; }
    }
    allocation a_e_zbsn5g8va908_9a167860 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_w0p8zr3wbrbn"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#repliesOf"; }
    }
    allocation a_e_zbsn5g8va908_9031b374 {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_wqmadc2cvaay"; targetPath = "src/model-service/diagram-changes.ts"; targetSymbol = "src/model-service/diagram-changes#placeElementChange"; }
    }
    allocation a_e_zbsn5g8va908_4b4a6d3d {
        @Allocation { source = "e_zbsn5g8va908"; target = "e_zy0xct9qandk"; targetPath = "src/diagram/view-model.ts"; targetSymbol = "src/diagram/view-model#buildViewModel"; }
    }
    allocation a_e_zeczkr84ch85_f1e6a419 {
        @Allocation { source = "e_zeczkr84ch85"; target = "e_fdr9pynk4z9r"; targetPath = "crates/sysml-ls/src/follow.rs"; targetSymbol = "crates::sysml-ls::follow"; }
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
    allocation a_e_zjf2gz2cx4de_9fa4aa92 {
        @Allocation { source = "e_zjf2gz2cx4de"; target = "e_7nm8x8x9ke9v"; targetPath = "crates/sysml-core/src/kpar.rs"; targetSymbol = "crates::sysml-core::kpar::export_kpar"; }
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
    allocation a_e_zth3mpsccfwe_d32b8650 {
        @Allocation { source = "e_zth3mpsccfwe"; targetGlob = "crates/sysml-planning/{Cargo.toml,src/*.rs}"; }
    }
    allocation a_e_zth3mpsccfwe_d068c893 {
        @Allocation { source = "e_zth3mpsccfwe"; target = "e_g7a7nzsesjfj"; targetPath = "crates/sysml-cli/src/skills_cmd.rs"; targetSymbol = "crates::sysml-cli::skills_cmd"; }
    }
    allocation a_e_zve1j16rayva_cc80201d {
        @Allocation { source = "e_zve1j16rayva"; target = "e_ztzrety0ycd5"; targetPath = "crates/sysml-physical/src/ids.rs"; targetSymbol = "crates::sysml-physical::ids::assign_ids"; }
    }
    allocation a_e_zxrygfszzqa0_831a0b40 {
        @Allocation { source = "e_zxrygfszzqa0"; target = "e_dva0v1cmb7ck"; targetPath = "src/requirements/editor.ts"; targetSymbol = "src/requirements/editor"; }
    }
    allocation a_e_zyk07vbxnb5z_8153f92c {
        @Allocation { source = "e_zyk07vbxnb5z"; targetGlob = "src/shared/edit/**"; }
    }
    allocation a_e_zyxwte9wcgg6_95a615c6 {
        @Allocation { source = "e_zyxwte9wcgg6"; target = "e_jgdxkm9b4gzf"; targetPath = "src/diagram/diagram-editor.ts"; targetSymbol = "src/diagram/diagram-editor"; }
    }
}
