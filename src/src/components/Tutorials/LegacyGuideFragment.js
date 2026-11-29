import {useEffect} from 'react';
import {useHistory, useLocation} from '@docusaurus/router';

// The original guides used both generated heading IDs and hand-written aliases.
const createHeadings = [
  {
    page: 'Manage',
    ids: ['manage-your-biomodels', '管理个人生化模型'],
    subsection: /^(list-toolbar|row-menu|version-protection|表头工具栏|行右侧菜单|删除时的版本保护)$/,
  },
];

const editHeadings = [
  {page: 'Edit/Detail', ids: ['detail', 'Detail']},
  {page: 'Edit/Detail/Components', ids: ['Components', '1-components']},
  {page: 'Edit/Detail/Parameters', ids: ['Parameters', '2-parameters']},
  {
    page: 'Edit/Detail/Compositions',
    ids: ['Compositions', '3-compositions'],
    subsection: /^(3[1-6]-.+|CompositionCalculation|CompositionRules|SulfurBalance|ThODNitrogenCoefficients|ClassicFractions|CompositionChecks)$/,
  },
  {page: 'Edit/Detail/Ionization', ids: ['Ionization', '4-ionization']},
  {
    page: 'Edit/Detail/Processes',
    ids: ['Processes', '5-processes'],
    subsection: /^(5[1-3]-.+|5\.[1-3]|rate-temperature)$/,
  },
  {page: 'Edit/Detail/Formula', ids: ['Formula']},
  {page: 'Edit/Detail/Actions', ids: ['OtherActions', '7-other-actions', '7-其它操作']},
  {
    page: 'Edit/Version',
    ids: ['Version', 'version', '版本--version'],
    subsection: /^(publish-version|version-history|version-sharing|restore-version)$/,
  },
  {page: 'Edit/Profile', ids: ['Profile', 'profile', '资料--profile'], subsection: /^quoted-projects$/},
];

const tankHeadings = [
  {page: 'Tanks/CSTR', sections: ['cstr']},
  {page: 'Tanks/Settlers', sections: ['takacs', 'choosing-takacs-settling-layers', '选择-takacs-沉淀池层数', 'takacs-step']},
];

const pumpHeadings = [
  {page: 'Pumps/AirPump', sections: ['airpump']},
  {page: 'Pumps/KLaPump', sections: ['klapump', 'bsm1']},
];

const dataSetHeadings = [
  {page: 'Edit/Detail', ids: ['detail']},
  {page: 'Edit/Detail/Flowchart', ids: ['flowchart'], sections: ['unit', 'targets']},
  {page: 'Tanks', ids: ['tanks']},
  {page: 'Pumps', ids: ['pumps']},
  ...tankHeadings,
  {page: 'Edit/Detail/Inputs', sections: ['inflows-and-measured-data', 'flows', 'connections', 'inflows-和测量数据']},
  {
    page: 'Edit/Detail/Environment', ids: ['environment'],
    sections: [
      'do-temperature',
      'oxygen-transfer-temperature',
      'airflow-from-kla',
    ],
  },
  {
    page: 'Controller', ids: ['control-loop', 'controller'],
    sections: [
      'trying-pi-settings-in-a-project',
      'presets-and-internal-configuration',
      '在-project-中试调-pi',
      '预设与内部配置',
    ],
  },
  {
    page: 'Edit/Detail/Sensor', ids: ['sensor'],
    sections: [
      'response-dynamics-and-the-measured-value',
      'continuous-measurement-and-the-different-time-intervals',
      'worked-example-dissolved-oxygen-rises-from-2-to-4-mgl',
      'noise-in-bsm1-and-other-treatment-plants',
      'bsm-presets-and-their-measurement-ranges',
      'sensor-timing',
      'sensor-equations',
      'sensor-step-example',
      'sensor-numerical-update',
      'sensor-noise',
      'sensor-bsm-presets',
    ],
  },
  {page: 'Assessment', ids: ['custom-performance-metrics', '自定义绩效指标']},
  {page: 'Edit/Detail/Actions', ids: ['other-actions', '其它操作']},
  {page: 'Edit/Version', ids: ['version']},
  {page: 'Edit/Profile', ids: ['profile']},
];

const projectHeadings = [
  {page: 'Edit/Detail', ids: ['detail']},
  {page: 'Edit/Detail/Variables', ids: ['solution']},
  {page: 'Edit/Detail/LinkedInputs', ids: ['linked-biomodel-and-dataset', '关联的-biomodel-和-dataset']},
  {page: 'Edit/Detail/Actions', ids: ['project-actions', 'project-操作']},
  {page: 'Edit/Detail/Actions', ids: ['saving-related-inputs-together', '关联输入的联合保存'], anchor: 'joint-save'},
  {page: 'Calculation', ids: ['calculation'], sections: ['console-settings']},
  {page: 'Calculation', ids: ['console-设置'], anchor: 'console-settings'},
  {page: 'Calculation/Results', ids: ['results', '计算结果']},
  {page: 'Edit/Version', ids: ['version']},
  {page: 'Edit/Profile', ids: ['profile']},
];

const dataSetOverviewHeadings = [
  {page: 'DataSet/Create', ids: ['create', 'Create'], sections: ['way_1', 'way_2', 'way_3', 'way_4', 'way_5', 'way_6']},
  {page: 'DataSet/Create', ids: ['1-create-from-blank', '1-空白新建'], anchor: 'way_1'},
  {page: 'DataSet/Create', ids: ['2-create-along-with-a-new-project', '2-随新建-project-一起新建'], anchor: 'way_2'},
  {page: 'DataSet/Create', ids: ['3-create-from-a-preset-layout', '3-从预设布局新建'], anchor: 'way_3'},
  {page: 'DataSet/Create', ids: ['4-import-from-an-xlsx-template', '4-从-xlsx-模板导入'], anchor: 'way_4'},
  {page: 'DataSet/Create', ids: ['5-clone-from-the-public-dataset-repository', '5-从公开-dataset-库克隆'], anchor: 'way_5'},
  {page: 'DataSet/Create', ids: ['6-clone-from-the-public-project-repository', '6-从公开-project-库克隆'], anchor: 'way_6'},
  {page: 'SimpoCLI/dataset-skill', ids: ['7-create-with-ai', 'way_7']},
  {page: 'DataSet/Edit', ids: ['edit', 'Edit', '编辑']},
  {page: 'DataSet/Edit/Detail', ids: ['detail', 'Detail']},
  {page: 'DataSet/Edit/Detail/Flowchart', ids: ['8-flowchart', 'FlowChart']},
  {page: 'DataSet/Edit/Detail/Flowchart', ids: ['1-unit', 'Unit'], anchor: 'unit'},
  {page: 'DataSet/Edit/Detail/Flowchart', ids: ['2-targets', 'Targets'], anchor: 'targets'},
  {page: 'DataSet/Tanks', ids: ['3-tanks', 'Tanks']},
  {page: 'DataSet/Pumps', ids: ['4-pumps', 'Pumps']},
  {page: 'DataSet/Edit/Detail/Inputs', ids: ['5-inflows-and-measured-data', 'Inflows', '5-inflows-和测量数据']},
  {page: 'DataSet/Edit/Detail/Inputs', ids: ['6-flows', 'Flows'], anchor: 'flows'},
  {page: 'DataSet/Edit/Detail/Inputs', ids: ['7-connections', 'Connections'], anchor: 'connections'},
  {page: 'DataSet/Edit/Detail/Actions', ids: ['9-other-actions', 'OtherActions', '9-其它操作']},
  {page: 'DataSet/Edit/Version', ids: ['version', 'Version']},
  {page: 'DataSet/Edit/Profile', ids: ['profile', 'Profile']},
];

const estimationSections = [
  'sce-ua-estimation', 'initial-population', 'population-and-search-budget', 'recommended-workflow',
  'sce-ua-参数估计', '初始总体', '总体和搜索预算', '推荐流程',
];

const taskSettingsHeadings = [
  {page: '', ids: ['', 'other-tasks', '其它任务'], anchor: 'tasks'},
  {page: 'Sensitivity', ids: ['sensitivity']},
  {page: 'Uncertainty', ids: ['uncertainty']},
  {page: 'Estimation', sections: estimationSections},
];

const calculationHeadings = [
  {
    page: 'Calculation/SteadyState',
    sections: [
      'steady-state-input-averaging-and-measured',
      'flow-and-inflow',
      'environment-temperature',
      'steady-state-representation-of-measured',
      'inflowflow-shift-order',
      'example-from-shift-to-steady-state-result',
      'steady-state-result-workbook',
      'hrt-and-srt',
      'steady-state-convergence-and-constraint',
      'choosing-the-window',
      'window-checks',
      'compatibility-parameters-and-metadata',
      '稳态计算的输入平均与-measured',
      'flow-和-inflow',
      'environment-温度',
      'measured-的稳态表示',
      'inflowflow-的偏移顺序',
      '从偏移到稳态结果的例子',
      '稳态结果-excel',
      'hrt-与-srt',
      '稳态收敛判据与-constraint',
      '窗口如何确定',
      '每个窗口检查什么',
      '兼容参数与结果标记',
    ],
  },
  {page: 'Calculation/Dynamic', sections: ['dynamic-input-interpolation', '动态输入插值方法']},
  {page: 'Calculation/Estimation', sections: estimationSections},
  {page: 'Calculation', ids: ['other-tasks', '其它任务', 'choose-the-next-guide', '按计算目的选择指南'], anchor: 'tasks'},
];

const headingsByGuide = {
  Calculation: calculationHeadings,
  TaskSettings: taskSettingsHeadings,
  DataSet: dataSetHeadings,
  DataSetTanks: tankHeadings,
  DataSetPumps: pumpHeadings,
  Project: projectHeadings,
  DataSetOverview: dataSetOverviewHeadings,
  Create: createHeadings,
  Edit: editHeadings,
  Detail: [{page: 'Detail/Actions', subsection: /^column-filters$/}],
};

export default function LegacyGuideFragment({guide}) {
  const history = useHistory();
  const {pathname, search, hash} = useLocation();

  useEffect(() => {
    let id;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }

    for (const {page, ids = [], sections = [], subsection, anchor} of headingsByGuide[guide]) {
      const isPage = ids.includes(id);
      if (isPage || sections.includes(id) || subsection?.test(id)) {
        const directory = pathname.replace(/\/[^/]+\/?$/, '');
        history.replace({
          pathname: page ? directory + '/' + page : directory,
          search,
          hash: anchor ? '#' + anchor : (isPage ? '' : hash),
        });
        return;
      }
    }
  }, [guide, history, pathname, search, hash]);

  return null;
}
