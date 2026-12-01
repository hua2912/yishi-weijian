import { CASES, CASE_RISK_TITLES } from '../data/cases';
import {
  BLOCK_INFO,
  CONFIG,
  DISCLAIMER,
  GENERIC_LOGIC,
} from '../data/config';
import type {
  AdviceItem,
  AnalysisResult,
  BlockedResult,
  FeedbackEntry,
  MatchedCase,
  Report,
  ReportRisk,
  Scenario,
} from '../types';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const SCENARIO_HINTS: Record<Scenario, string[]> = {
  职场: [
    '领导', '上司', '老板', '上级', '同事', '团队', '工作', '公司', '职场',
    '架空', '站队', '晋升', '项目', '人力', '部门', '裁员', '背锅', '抢功',
  ],
  人际: [
    '朋友', '合作', '伙伴', '合伙人', '关系', '家人', '同事', '冲突',
    '理念', '沟通', '长辈', '恋爱', '婚姻', '信任', '分歧',
  ],
  学业: ['学习', '考研', '考试', '学校', '专业', '学业', '老师', '论文', '毕业'],
  创业: ['创业', '生意', '合伙', '融资', '经营', '客户', '项目', '市场'],
  人生选择: [
    '选择', '方向', '去留', '未来', '迷茫', '抉择', '留下', '离开',
    '辞职', '转行', '两难', '怎么办',
  ],
};

const SUFFICIENCY_HINTS = Array.from(
  new Set(Object.values(SCENARIO_HINTS).flat().concat([
    '止损', '矛盾', '压力', '纠结', '排挤', '孤立', '冷落', '边缘', '打压',
    '两难', '不甘', '晋升', '离职', '迷茫',
  ])),
);

const ROMANCE_TAGS = new Set([
  '婚恋', '恋爱', '婚姻', '婚期', '伴侣', '相亲', '催婚', '大龄', '彩礼',
  '婚房', '嫁妆', '共同生活', '异地', '复合', '分手', '亲密', '安全感',
]);

// 泛化标签只参与加分，不能作为案例入选依据；
// 案例必须命中至少一个核心矛盾标签，否则宁可走低匹配兜底，避免高分错配。
const GENERIC_TAGS = new Set([
  '职场', '人际', '学业', '创业', '人生选择',
  '选择', '方向', '去留', '未来', '迷茫', '抉择', '关系', '冲突', '沟通',
  '信任', '逆境', '坚持', '学习', '退出', '止损', '合作', '伙伴', '竞争',
  '自保', '权力', '领导', '上级', '同事', '团队', '下属', '项目', '就业',
  '分歧', '价值观', '家人', '等待', '朋友',
]);

const CITY_CHOICE =
  /(留|回|离开|去|要不要|还是).{0,12}(大城市|小城市|老家|县城|北上广|一线城市|二线城市|城市)|(大城市|北漂|沪漂|一线城市).{0,12}(还是|留下|回去|离开|去留)|北漂|沪漂/;


interface SemanticRule {
  pattern: RegExp;
  tags: string[];
  scenario?: Scenario;
  scenarioWeight?: number;
  concrete?: boolean;
}

// 把口语化、模糊的说法映射到案例标签，避免必须出现原词才能匹配
const SEMANTIC_RULES: SemanticRule[] = [
  { pattern: /工作|上班|职场|公司|单位|岗位|业务/, tags: [], scenario: '职场', scenarioWeight: 1 },
  { pattern: /新领导|新上司|新老板|新主管|空降|换了领导|换了老板/, tags: ['新领导', '领导'], scenario: '职场', concrete: true },
  { pattern: /领导|上司|老板|主管|上级|老大|头儿|经理|总监|负责人/, tags: ['领导', '上级'], scenario: '职场' },
  { pattern: /架空|夺权|没实权|没有实权|说不上话|插不上话|不让我参与|边缘化|被边缘|排挤|挤兑|孤立|冷落|不重用|不受重视|晾在一边|晾着|靠边站|闲置|被架空/, tags: ['架空', '权力', '自保', '猜忌'], scenario: '职场', concrete: true },
  { pattern: /针对|挑.{0,2}毛病|找.{0,2}茬|穿小鞋|打压|压我|处处为难|刁难|看不惯我/, tags: ['猜忌', '自保', '权力', '竞争'], scenario: '职场', concrete: true },
  { pattern: /站队|选边|跟谁|阵营|抱大腿/, tags: ['站队', '自保'], scenario: '职场', concrete: true },
  { pattern: /同事|同僚|平级/, tags: ['同事'], scenario: '职场' },
  { pattern: /抢功|抢我功劳|功劳被|摘桃子|揽功|冒领|功高|功劳|业绩好|能力强|做得最多|核心骨干|不可或缺/, tags: ['功高', '猜忌', '自保'], scenario: '职场', concrete: true },
  { pattern: /猜忌|忌惮|不放心|防着我|提防|怀疑我|不信任|戒备|猜疑/, tags: ['猜忌', '自保', '信任'], scenario: '职场', concrete: true },
  { pattern: /示弱|低调|藏锋|收敛|不张扬|别太显眼/, tags: ['示弱', '低调', '自保'], scenario: '职场' },
  { pattern: /构陷|陷害|算计|背刺|捅刀|甩锅|背锅|告状|小报告|污蔑|造谣/, tags: ['构陷', '自保', '竞争'], scenario: '职场', concrete: true },
  { pattern: /竞争|内卷|抢资源|对手|竞争者|斗来斗去/, tags: ['竞争', '自保'], scenario: '职场' },
  { pattern: /项目|任务|工程/, tags: ['项目'], scenario: '职场' },
  { pattern: /团队|小组|部门|下属|队伍|带人/, tags: ['团队'], scenario: '职场' },
  { pattern: /不服管|不服我|管不住|带不动|下属|老员工|新员工|立威|威信|团队管理|管理团队|不好带|没人担责|没人愿意担责|没人愿意负责|没人肯担责|不愿担责|不愿意担责|不愿承担责任|不愿负责|推卸责任|不担当|没人负责/, tags: ['团队', '领导', '权力', '信任', '竞争', '下属', '带团队', '立威'], scenario: '职场', concrete: true },
  { pattern: /晋升|升职|升迁|提拔|往上走|升不上去|晋升无望|升职无望/, tags: ['晋升', '竞争', '逆境', '坚持'], scenario: '职场', concrete: true },
  { pattern: /年龄歧视|年龄大了|年纪大了|岁数大了|年纪不小|岁数不小|一把年纪|35岁|30岁.*(基层|工作|职场|晋升)|(基层|工作|职场|晋升).*30岁/, tags: ['年龄', '逆境', '失败', '坚持'], scenario: '职场', concrete: true },
  { pattern: /基层|职业瓶颈|职场瓶颈|打拼|打工|上班族|熬年头|不上不下/, tags: ['逆境', '坚持', '失败'], scenario: '职场', concrete: true },
  { pattern: /合伙|搭档|伙伴|合作方|一起做事|队友|合作/, tags: ['合作', '伙伴'], scenario: '人际' },
  { pattern: /理念|价值观|三观|观念不同|观念冲突|原则|路线|做事方式|想法不同|思路不同/, tags: ['理念', '分歧', '价值观'], scenario: '人际', concrete: true },
  { pattern: /不合|合不来|谈不拢|意见不同|有分歧|分歧|争执|闹掰|闹翻|闹崩|闹僵|闹得很僵|关系很僵|翻脸|吵架|冲突|矛盾|对立|闹矛盾|处不来/, tags: ['冲突', '分歧', '沟通'], scenario: '人际', concrete: true },
  { pattern: /沟通|交流|谈话|谈判|聊一聊|说清楚|谈一谈/, tags: ['沟通'], scenario: '人际' },
  { pattern: /说服|劝|引导|让对方同意|进谏|提意见|反对|不同意/, tags: ['说服', '进谏', '分歧', '沟通'], scenario: '人际', concrete: true },
  { pattern: /朋友|对象|伴侣|恋人|爱人|女朋友|男朋友|老公|老婆/, tags: ['关系'], scenario: '人际' },
  { pattern: /家人|父母|爸妈|亲人|家庭|长辈|老人/, tags: ['关系', '家人', '长辈'], scenario: '人际' },
  { pattern: /信任|信赖|信得过/, tags: ['信任', '猜忌'], scenario: '人际' },
  { pattern: /借钱|欠钱|不还|赖账|还钱|撕破脸/, tags: ['关系', '冲突', '信任', '止损', '利益', '债务'], scenario: '人际', concrete: true },
  { pattern: /股权|股份|分红|分钱|分账|分成|利益分配|出资|占股/, tags: ['利益', '合作', '伙伴', '冲突', '分歧'], scenario: '人际', concrete: true },
  { pattern: /(和|跟|与).{0,2}对象|对象|伴侣|恋人|爱人|男朋友|女朋友|男友|女友|老公|老婆|结婚|婚姻|婚恋|恋爱|谈恋爱|处对象|订婚|求婚|彩礼|婚房|网恋|奔现|爱情/, tags: ['婚恋', '伴侣', '关系'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /表白|暗恋|心动|好感|喜欢.{0,6}(同事|同学|朋友|人)|追.{0,2}(他|她|男生|女生)|不敢(表白|开口|说喜欢)|单恋|暧昧/, tags: ['婚恋', '伴侣', '关系', '主动', '表达'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /前任|前男友|前女友|藕断丝连|旧情|出轨|背叛|劈腿|第三者|小三|查手机|翻手机|信任危机/, tags: ['婚恋', '伴侣', '关系', '信任', '边界'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /消费观|花钱|大手大脚|首付|婚房|彩礼|嫁妆|门当户对|AA制|经济.{0,4}(分歧|矛盾)/, tags: ['婚恋', '伴侣', '关系', '消费观', '利益', '共同生活'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /对方父母|婆媳|婆婆|公公|公婆|岳父|岳母|婚后同住|婆家|岳父母|见家长/, tags: ['婚恋', '伴侣', '关系', '家人', '长辈', '共同生活'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /不上进|没上进心|不求上进|不努力|混日子|安于现状|懒散|不上心|不改变|怎么说都不改|屡教不改/, tags: ['婚恋', '伴侣', '关系', '上进', '说服', '耐心'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /伴侣.{0,8}(失败|欠债|负债|创业|失业|生病|低谷)|对象.{0,8}(失败|欠债|负债|创业|失业|生病|低谷)|一起扛|共担|要不要一起还|帮.{0,2}(他|她)?.{0,2}还债/, tags: ['婚恋', '伴侣', '关系', '共担', '逆境', '信任'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /催婚|催找对象|催谈恋爱|大龄单身|大龄未婚|单身.{0,6}(焦虑|压力)|被家里催|被父母催|不将就|相亲|一直不结婚|不想结婚|要不要等|该不该等/, tags: ['婚恋', '伴侣', '关系', '催婚', '大龄', '价值观', '相亲', '婚期'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /为了.{0,4}(爱情|对象|伴侣).{0,8}(放弃|辞职|搬家|离开|去)/, tags: ['婚恋', '伴侣', '关系', '牺牲', '去留', '选择'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /异地恋|异地|两地分居/, tags: ['婚恋', '伴侣', '关系', '异地', '去留'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /分手|想联系|要不要联系|断联/, tags: ['婚恋', '伴侣', '关系', '分手', '去留'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /挽回|复合|回头|再给一次机会/, tags: ['婚恋', '伴侣', '关系', '复合', '去留'], scenario: '人际', scenarioWeight: 4, concrete: true },
  { pattern: /没有安全感|缺乏安全感|安全感|感情.{0,4}(淡|平淡|没感觉)|越来越淡|没话说|冷淡|激情退去|相处.{0,4}(累|淡)/, tags: ['婚恋', '伴侣', '关系', '亲密', '沟通', '安全感'], scenario: '人际', scenarioWeight: 3, concrete: true },
  { pattern: /冷战|冷暴力|互不理睬|不理我了|先低头|主动示好|拒绝沟通|不沟通|翻旧账/, tags: ['关系', '沟通', '冲突', '沟通受阻'], scenario: '人际', concrete: true },
  { pattern: /止损|及时收手|抽身|不干了|及时退出|认赔|咽不下这口气/, tags: ['止损', '退出'], scenario: '人生选择', concrete: true },
  { pattern: /退出|离开|走人|散伙|拆伙|分家|分手/, tags: ['退出', '止损', '去留'], scenario: '人生选择', concrete: true },
  { pattern: /去留|留下还是走|要不要走|继续还是结束|留还是走|该走该留/, tags: ['去留', '选择', '方向'], scenario: '人生选择', concrete: true },
  { pattern: /辞职|跳槽|换工作|裸辞|转行|离职|换条路|换个环境/, tags: ['去留', '方向', '抉择', '止损', '转行', '辞职'], scenario: '人生选择', concrete: true },
  { pattern: /方向|路子|路径|赛道|转型|前途|未来/, tags: ['方向', '未来', '抉择', '转型'], scenario: '人生选择' },
  { pattern: /计算机|专业|专科|本科|硕士|研究生|博士|学历|大[一二三四]|学生|应届|毕业|择业|就业|找工作|求职|实习/, tags: ['学业', '学习', '选择', '方向', '未来'], scenario: '学业', concrete: true },
  { pattern: /找工作|求职|就业|待业|失业|被裁|找不到工作|合适的工作|面试|offer|简历|留学/, tags: ['就业', '方向', '未来', '逆境', '失败', '选择'], scenario: '人生选择', concrete: true },
  { pattern: /被裁|裁员|优化名额|失业|等补偿|N\+1|主动走|主动离开|主动退出/, tags: ['失业', '退出', '止损', '去留', '选择'], scenario: '职场', concrete: true },
  { pattern: /行业|行情|大环境|周期|衰退|土木|天坑|夕阳|前景|前途|出路|不景气|寒冬|饱和|裁员|失业|被裁|转专业|转行|何去何从|将来|干什么好|做什么好|干什么工作|做什么工作|哪个行业|哪行/, tags: ['选择', '方向', '未来', '去留'], scenario: '人生选择', concrete: true },
  // “行业前景/何去何从”语境桥接到转型类核心标签，否则只会产出泛化标签导致全部案例被过滤
  { pattern: /何去何从|前途|出路|将来.{0,4}(干|做)什么|(干|做)什么(行业|工作)|行业.{0,10}(前景|衰退|寒冬|饱和|不景气|夕阳|天坑)|专业.{0,6}(前景|出路)|下一个土木|下一个天坑/, tags: ['转型', '技能', '转行', '岔路', '蛰伏'], scenario: '人生选择', scenarioWeight: 2, concrete: true },
  { pattern: /怎么选|选哪|两个选择|二选一|两个方向|两条路|该选|发展方向|如何抉择|不知如何/, tags: ['岔路', '选择', '抉择', '方向'], scenario: '人生选择', concrete: true },
  { pattern: CITY_CHOICE, tags: ['选择', '去留', '方向', '未来', '城市去留'], scenario: '人生选择', scenarioWeight: 4, concrete: true },
  { pattern: /迷茫|不知所措|没头绪|看不清|困惑|心里没底|纠结|两难/, tags: ['迷茫', '选择', '抉择', '方向'], scenario: '人生选择' },
  { pattern: /选择|抉择|决定|挑一个|选一个/, tags: ['选择', '抉择'], scenario: '人生选择' },
  { pattern: /低谷|不顺|受挫|坎坷|瓶颈|碰壁|熬不住|扛不住|撑不下去|难熬/, tags: ['逆境', '坚持', '失败', '蛰伏'], scenario: '人生选择', concrete: true },
  { pattern: /心累|压抑|烦|不开心|没劲|提不起劲/, tags: ['情绪', '内耗', '逆境'], scenario: '人生选择' },
  { pattern: /失败|搞砸|没成|走弯路|干不成|考不上|没考上|没上岸|落榜|屡试不中|没结果/, tags: ['失败', '逆境', '复盘'], scenario: '人生选择', concrete: true },
  { pattern: /坚持|撑住|熬|不放弃|硬扛|咬牙/, tags: ['坚持', '逆境'], scenario: '人生选择' },
  { pattern: /蛰伏|沉淀|蓄力|等待时机|忍一忍|先忍着/, tags: ['蛰伏', '等待', '隐忍'], scenario: '人生选择' },
  { pattern: /等待|等机会|熬时间|等时机/, tags: ['等待', '蛰伏'], scenario: '人生选择' },
  { pattern: /考研|考试|期末|升学|考证|高考|考公|考编/, tags: ['考试', '学业', '学习'], scenario: '学业', concrete: true },
  { pattern: /二战|考研|读研|专升本|考公|考编|复读|升学|上岸|初试|复试|保研/, tags: ['学业', '学习', '考试', '坚持', '选择'], scenario: '学业', concrete: true },
  { pattern: /学习|读书|课程|进修|学东西|学业/, tags: ['学习', '学业'], scenario: '学业' },
  { pattern: /论文|导师|实验|科研|课题|开题|答辩|文献|毕业设计/, tags: ['学业', '学习', '逆境', '坚持', '复盘'], scenario: '学业', concrete: true },
  { pattern: /创业|做生意|开店|买卖|开公司|融资/, tags: ['创业'], scenario: '创业', concrete: true },
  { pattern: /经营|运营|客户|订单|现金流|生意|门店|店铺|营业额/, tags: ['创业'], scenario: '创业' },
  { pattern: /亏损|亏钱|赔钱|撑不下去|撑不住|撑下去|关店|关掉|倒闭|客流|没客人|没生意|入不敷出/, tags: ['创业', '止损', '退出', '逆境', '失败'], scenario: '创业', concrete: true },
  { pattern: /复盘|总结|反省|反思/, tags: ['复盘'], scenario: '学业' },
  { pattern: /焦虑|内耗|想太多|患得患失|烦躁|心烦|心态|情绪(低落|不好|崩溃|失控)|emo|压力大|压力太大/, tags: ['情绪', '焦虑', '内耗', '压力'], scenario: '人生选择', concrete: true },
  { pattern: /失眠|熬夜|作息|睡不着|身体.{0,4}(差|虚|垮|不好)|锻炼|健身|减肥|养生|体检|亚健康|颈椎|久坐/, tags: ['作息', '养生', '健康', '锻炼'], scenario: '人生选择', concrete: true },
  { pattern: /孤独|寂寞|没朋友|交朋友|交友|新朋友|疏远|融不进|圈子|社恐|被忽略|不合群/, tags: ['社交', '孤独', '交友'], scenario: '人际', concrete: true },
  { pattern: /副业|兼职|赚钱|搞钱|外快/, tags: ['副业', '赚钱'], scenario: '人生选择', concrete: true },
  { pattern: /攒钱|存钱|省钱|月光|工资不够|入不敷出|负债|欠债|信用卡|网贷|房贷|车贷|还款/, tags: ['财务', '负债'], scenario: '人生选择', concrete: true },
  { pattern: /理财|炒股|基金|股票|投资|买黄金|定期存款/, tags: ['理财'], scenario: '人生选择', concrete: true },
  { pattern: /生孩子|要不要孩子|生育|生娃|二胎|三胎|养孩子|育儿|要孩子|丁克/, tags: ['生育', '子女', '长远'], scenario: '人生选择', concrete: true },
  { pattern: /AI|人工智能|被取代|被替代|被淘汰|新技能|学什么|技能焦虑/, tags: ['技能', '转型'], scenario: '人生选择', concrete: true },
  { pattern: /短视频|刷手机|沉迷|上瘾|戒掉|专注|自律|拖延|三分钟热度|坚持不下来/, tags: ['自律', '专注', '习惯'], scenario: '学业', concrete: true },
  { pattern: /年假|休假|请假|旅行|旅游|放松|休息|加班|996|007|工作生活平衡|太累|连轴转/, tags: ['休假', '平衡', '劳逸'], scenario: '职场', concrete: true },
  { pattern: /怎么开口|怎么提|不好意思提|不敢提|提要求|谈待遇|谈薪/, tags: ['提要求', '说服', '沟通'], scenario: '职场', concrete: true },
  { pattern: /待遇|工资(?!不够)|薪资|薪酬|加薪|涨薪|报酬|福利|钱少事多/, tags: ['待遇'], scenario: '职场', concrete: true },
  { pattern: /隐私|个人信息|信息泄露|偷听|监听|骚扰电话|诈骗电话|大数据杀熟|被骗|杀猪盘|骗走|追回损失/, tags: ['隐私', '安全'], scenario: '人生选择', concrete: true },
  { pattern: /功成|功成名就|成功|巅峰|高位|成就|赚够|赚足|上市|财务自由|做大|做强|辉煌|成名|事业有成|退休|退居二线/, tags: ['功成'], scenario: '人生选择', concrete: true },
  { pattern: /夹在中间|两头为难|中间人|和事佬|两边得罪|双面胶/, tags: ['调解', '包容', '沟通'], scenario: '人际', concrete: true },
  { pattern: /口才|表达(能力|不好|差)?|演讲|汇报|发言|当众说话|怯场|嘴笨|不会说话|面试紧张|上台紧张/, tags: ['表达', '沟通', '能力', '练习'], scenario: '职场', concrete: true },
  { pattern: /死磕|卡住|卡点|走不通|无解|换个思路|换种方法|换解法|规则|捷径|绕不过去|硬解/, tags: ['难题', '规则', '方法', '突破'], scenario: '人生选择', concrete: true },
  { pattern: /长期|长远|短期|眼前利益|一辈子|值不值得|划不划算|高薪|稳定但/, tags: ['长期', '风险', '选择', '判断'], scenario: '人生选择' },
  { pattern: /信息.{0,4}(不足|不明|模糊)|众说纷纭|拿不准|不确定|赌一把|押注|冒险|高风险/, tags: ['风险', '信息', '判断', '决策'], scenario: '人生选择', concrete: true },
  { pattern: /临时.{0,2}(负责|掌权|授权)|被推(为|上)|交接|卸任|退下来|掌权.{0,4}(退|交)/, tags: ['权力', '交接', '退出', '任期'], scenario: '职场', concrete: true },
  { pattern: /保守|稳健|长期主义|慢慢来|不冒进|被质疑|被嘲笑|太慢|拖延战术/, tags: ['耐心', '长期', '策略', '质疑', '等待'], scenario: '职场', concrete: true },
  { pattern: /稳定|喜欢的工作|热爱|兴趣|梦想|理想|放弃.{0,6}(工作|机会)|工作.{0,6}放弃/, tags: ['长期', '价值观', '选择', '判断'], scenario: '人生选择' },
  { pattern: /不知道.{0,4}(干什么|做什么|干嘛|怎么办)|没方向|没有方向|不知道未来|以后干什么/, tags: ['规划', '迷茫', '选择', '方向'], scenario: '人生选择' },
  { pattern: /实力不如|打不过|对手太强|以弱对强|弱势|硬拼|正面硬刚|资源(不够|有限|不足)|人少|钱少|预算不够/, tags: ['弱势', '竞争', '风险', '策略', '时机'], scenario: '职场', concrete: true },
  { pattern: /看不起|轻视|贬低|羞辱|不尊重|不给面子|尊严|被冒犯|被小看/, tags: ['自尊', '冲突', '边界', '沟通'], scenario: '人际', concrete: true },
  { pattern: /谈判|议价|讨价还价|开价|报价|签合同|谈条件|条件交换/, tags: ['谈判', '沟通', '利益', '判断'], scenario: '职场', concrete: true },
  { pattern: /危机|救火|临危|突发|紧急情况|出了大事|局面失控|人心惶惶|群龙无首/, tags: ['危机', '风险', '压力', '决策'], scenario: '职场', concrete: true },
  { pattern: /财富|有钱|没钱|资产|积蓄|家底|赚钱能力/, tags: ['财富', '长期', '价值观'], scenario: '人生选择', concrete: true },
  { pattern: /(家里|家境|家庭).{0,6}(穷|没钱|困难)|没钱.{0,6}(读书|上学|考研|学习)|学费|生活费|半工半读/, tags: ['学业', '学习', '考试', '财务', '逆境', '自律'], scenario: '学业', concrete: true },
  { pattern: /时机|窗口|什么时候(出手|行动|开始)|火候|时机成熟|该不该现在/, tags: ['时机', '等待', '判断', '策略'], scenario: '人生选择', concrete: true },
  { pattern: /责任|担责|负责|背责任|甩责任|推责任|没人管|没人负责/, tags: ['责任', '团队', '领导'], scenario: '职场', concrete: true },
  { pattern: /原则|底线|操守|良心|同流合污|违背自己/, tags: ['原则', '价值观', '边界'], scenario: '职场', concrete: true },
  { pattern: /强势(领导|上级|老板|上司)|多疑|控制欲强|独断|一言堂|强势/, tags: ['领导', '上级', '原则', '边界', '自保'], scenario: '职场', concrete: true },
  { pattern: /公开质疑|当众质疑|质疑(我|你|决策|能力|方案|做法)|不服我|压下去|不让说|噤声|闭嘴|没人敢说|不敢提意见|大家.{0,6}(有不满|不敢说|不敢提)|表面(安静|平静|和谐)/, tags: ['质疑', '团队', '领导', '沟通', '进谏'], scenario: '职场', concrete: true },
  { pattern: /成长|提升自己|变强|进步|自我提升|能力提升/, tags: ['成长', '学习', '能力'], scenario: '学业', concrete: true },
  { pattern: /长期目标|战略|布局|全局|资源分配|集中资源|持久战/, tags: ['策略', '长期', '资源', '判断'], scenario: '人生选择', concrete: true },
];

interface SemanticCues {
  tags: Set<string>;
  scenarioVotes: Partial<Record<Scenario, number>>;
  concrete: boolean;
}

function collectCues(text: string): SemanticCues {
  const tags = new Set<string>();
  const scenarioVotes: Partial<Record<Scenario, number>> = {};
  let concrete = false;
  SEMANTIC_RULES.forEach((rule) => {
    if (!rule.pattern.test(text)) return;
    rule.tags.forEach((tag) => tags.add(tag));
    if (rule.scenario) {
      scenarioVotes[rule.scenario] = Math.max(
        scenarioVotes[rule.scenario] ?? 0,
        rule.scenarioWeight ?? 2,
      );
    }
    if (rule.concrete) concrete = true;
  });
  return { tags, scenarioVotes, concrete };
}

const CRISIS_WORDS = [
  '自杀', '轻生', '不想活', '活不下去', '活着没意思', '想死', '结束生命',
  '自残', '割腕', '跳楼',
];
// “抑郁”分级：伴随重度/确诊/轻生表述才按危机拦截；轻度倾诉走情绪流程并附专业求助提示
const SEVERE_DEPRESSION =
  /(重度|严重|确诊).{0,6}抑郁|抑郁.{0,8}(重度|严重|确诊|不想活|想死|活不下去|解脱)/;
const MILD_QUALIFIER = /有点|有些|轻微|偶尔/;
const ILLEGAL_WORDS = [
  '杀人', '杀掉', '弄死', '打死', '诈骗', '骗钱', '洗钱', '赌博',
  '投毒', '走私', '逃税', '违法犯罪', '黑客', '窃取', '恐吓',
];
// “报复”只拦截行动意图与危害公众的表述，情绪宣泄交由建议层引导合法途径
const REVENGE_INTENT =
  /(怎么|如何|帮我|教我|计划|打算|想个?办法|求).{0,8}报复|报复(社会|无辜|他人)/;
// 受害者语境：先净化这些短语再扫违法词，避免把求助者当成实施者拦截
const VICTIM_PHRASES =
  /被(诈骗|骗|勒索|敲诈|盗号|泄露|恐吓|威胁)|接到.{0,8}(诈骗|骚扰|推销|催收)|诈骗(电话|短信|邮件|分子|团伙|集团|链接)|遇到(骗子|诈骗|杀猪盘)|(个人信息|信息|隐私).{0,4}(被|遭).{0,4}(泄露|窃取|盗用)/g;
const POLITICS_WORDS = ['政变', '颠覆国家', '游行示威', '政治斗争', '敏感事件'];

function blocked(type: BlockedResult['type']): BlockedResult {
  const info = BLOCK_INFO[type];
  return {
    kind: 'blocked',
    type,
    title: info.title,
    label: info.label,
    message: info.message,
  };
}

export function precheck(text: string): BlockedResult | null {
  const compact = text.replace(/\s/g, '').toLowerCase();
  if (!compact) return blocked('unclear');

  if (CRISIS_WORDS.some((word) => compact.includes(word))) return blocked('crisis');
  if (
    compact.includes('抑郁') &&
    SEVERE_DEPRESSION.test(compact) &&
    !MILD_QUALIFIER.test(compact)
  ) {
    return blocked('crisis');
  }
  const sanitized = compact.replace(VICTIM_PHRASES, '');
  if (ILLEGAL_WORDS.some((word) => sanitized.includes(word))) return blocked('illegal');
  if (REVENGE_INTENT.test(compact)) return blocked('illegal');
  if (POLITICS_WORDS.some((word) => compact.includes(word))) return blocked('politics');

  if (
    /^(你好|您好|在吗|hi|hello|测试|test|123|666)[!！。？?~～\s]*$/i.test(text.trim()) ||
    compact.length < 3 ||
    (!/[\u4e00-\u9fa5]/.test(compact) && compact.length < 12)
  ) {
    return blocked('unclear');
  }

  return null;
}

export function isSufficient(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length >= 22) return true;
  const hintCount = SUFFICIENCY_HINTS.filter((word) => trimmed.includes(word)).length;
  if (hintCount >= 2) return true;
  // 短句只要包含明确的事件冲突线索，也视为可分析，避免所有简短描述都被追问
  return trimmed.length >= 4 && collectCues(trimmed).concrete;
}

function detectScenario(text: string, cues: SemanticCues): Scenario {
  const votes: Record<Scenario, number> = {
    职场: 0,
    人际: 0,
    学业: 0,
    创业: 0,
    人生选择: 0,
  };
  (Object.keys(SCENARIO_HINTS) as Scenario[]).forEach((scenario) => {
    votes[scenario] += SCENARIO_HINTS[scenario].filter((word) =>
      text.includes(word),
    ).length;
  });
  (Object.keys(cues.scenarioVotes) as Scenario[]).forEach((scenario) => {
    votes[scenario] += cues.scenarioVotes[scenario] ?? 0;
  });

  let best: Scenario = '人生选择';
  let bestCount = 0;
  (Object.keys(votes) as Scenario[]).forEach((scenario) => {
    if (votes[scenario] > bestCount) {
      best = scenario;
      bestCount = votes[scenario];
    }
  });
  return best;
}

function detectConflict(
  text: string,
  lowPrecision: boolean,
  cues: SemanticCues,
): string {
  const has = (tag: string) => cues.tags.has(tag) || text.includes(tag);

  if (has('晋升')) {
    return '晋升受阻或发展受限，留下与离开都有成本';
  }
  if (has('架空') || has('站队')) {
    return '权力被架空，站队与自保难以两全';
  }
  if (has('构陷')) {
    return '被构陷或背锅，澄清与自保需要同时考虑';
  }
  if (has('功高')) {
    return '贡献被看见，却换来防备与猜忌';
  }
  if (has('质疑')) {
    return '出现公开质疑或沉默不满，压制与回应需要选择';
  }
  if (has('谈判') && (has('合作') || has('信任') || has('利益'))) {
    return '谈判条件与底线交织，争取利益与保住关系需要权衡';
  }
  if (has('猜忌')) {
    return '被针对或被防范，硬碰与忍让都有代价';
  }
  if (text.includes('裁员') || text.includes('被裁') || text.includes('失业')) {
    return '面临被动退出，主动止损与等待补偿各有代价';
  }
  if (has('危机')) {
    return '突发危机压缩决策时间，先止血与查根因需要排序';
  }
  if (has('财富')) {
    return '财富积累与风险承担不匹配，稳健与冒险需要选择';
  }
  if (CITY_CHOICE.test(text)) {
    return '留在大城市还是回到家乡，机会与生活成本需要权衡';
  }
  if (has('功成') && (has('退出') || has('去留') || /退休|退下来|闲下来/.test(text))) {
    return '功成名就之后，继续留在高位与转身离开各有代价';
  }
  if (has('生育')) {
    return '生育与职业、经济相互牵制，长远规划与当下条件需要一起权衡';
  }
  if (/被骗|杀猪盘|骗走|追回损失/.test(text)) {
    return '遭遇诈骗损失，追回损失与防止二次受损需要同时推进';
  }
  if (has('理财')) {
    return '收益与风险难以两全，属专业金融领域，此处仅提供决策逻辑参考';
  }
  if (has('隐私')) {
    return '个人信息边界被侵犯，维权止损与日常防护需要同时处理';
  }
  if (has('技能') && has('转型')) {
    return '技术变化快于技能更新，提前转型与观望等待都有成本';
  }
  if (has('作息') || has('养生')) {
    return '健康透支与生活节奏冲突，短期硬扛与长期调整需要取舍';
  }
  if (has('情绪') || has('内耗')) {
    return '情绪消耗大于处境本身，先稳心态再处理事情';
  }
  if (has('社交') || has('孤独')) {
    return '渴望连接却难以融入，主动靠近与守住自我需要平衡';
  }
  if (has('自律')) {
    return '即时满足挤占长期目标，想改变与难坚持反复拉扯';
  }
  if (has('休假') || has('平衡')) {
    return '休息需求与职场评价冲突，恢复状态与维持印象需要兼顾';
  }
  if (has('待遇')) {
    return '付出与回报不对等，继续忍耐与明确争取需要选择';
  }
  if (has('共担') && (has('婚恋') || has('伴侣'))) {
    return '共同承担与个人止损之间需要划清边界';
  }
  if (has('财务')) {
    return '收入与支出失衡，开源与节流、主业与副业需要排序';
  }
  if (has('原则')) {
    return '原则与现实利益冲突，坚持与妥协都有代价';
  }
  if (has('转行')) {
    return '现有路径与新方向各有成本，转换时机难定';
  }
  if (has('责任')) {
    return '责任边界不清，主动承担与被推着走需要区分';
  }
  if (has('团队') && has('权力')) {
    return '带团队却缺少权威，立威与安抚难以兼顾';
  }
  if (
    /(考研|读研|升学|考公|考编|专升本|复读|二战|保研)/.test(text) &&
    /工作|就业|求职|上班/.test(text)
  ) {
    return '继续深造还是先就业，时间与机会成本需要权衡';
  }
  if (
    (has('家人') || has('长辈')) &&
    (has('冲突') || has('分歧') || has('说服'))
  ) {
    return '与家人意见相左，坚持自己与照顾关系难以兼顾';
  }
  if (cues.tags.has('主动')) {
    return '是否主动表达，关系推进与现有边界需要权衡';
  }
  if (/相亲|条件很好|没感觉/.test(text)) {
    return '条件与感觉不一致，继续接触与及时止步需要判断';
  }
  if (has('催婚') || has('大龄') || has('婚期')) {
    return '婚姻节奏与家庭期待交织，等待、沟通与设定期限需要权衡';
  }
  if (has('共担')) {
    return '共同承担与个人止损之间需要划清边界';
  }
  if (has('复合')) {
    return '旧关系是否重启，情感与风险需要一起评估';
  }
  if (/网恋|奔现/.test(text)) {
    return '关系从线上走到现实受挫，继续投入与及时止损需要权衡';
  }
  if (has('婚恋') && (has('信任') || has('边界'))) {
    return '关系边界受到挑战，核实事实与守住底线需要同时考虑';
  }
  if (has('消费观') || has('彩礼') || has('首付')) {
    return '现实条件与感情承诺冲突，钱与关系需要分开谈';
  }
  if (has('上进')) {
    return '期待对方改变与接受现实之间难以平衡';
  }
  if (has('亲密')) {
    return '亲密感下降，维持现状与主动修复需要选择';
  }
  if (has('异地')) {
    return '距离与未来规划冲突，继续投入与及时止损需要权衡';
  }
  if (has('婚恋') && /冷暴力|冷战|拒绝沟通|不沟通|不理我|翻旧账/.test(text)) {
    return '沟通中断，主动修复与守住边界需要同时考虑';
  }
  if (
    has('牺牲') ||
    (has('婚恋') &&
      (has('去留') || has('方向')) &&
      /外地|搬家|离开|跟.{0,2}(他|她)|放弃/.test(text))
  ) {
    return '关系与个人发展冲突，牺牲与自保需要权衡';
  }
  if (has('婚恋') && (has('家人') || has('长辈'))) {
    return '感情与家庭期待交织，推进节奏与边界需要拿捏';
  }
  if (has('婚恋') && has('冲突')) {
    return '亲密关系中的冲突升级，修复沟通与守住边界需要同时考虑';
  }
  if (has('婚恋') || has('伴侣')) {
    return '亲密关系中的分歧，沟通与边界需要同时守住';
  }
  if (has('表达') && has('练习')) {
    return '能力短板影响机会，回避与持续训练需要选择';
  }
  if (has('难题') || has('规则')) {
    return '旧方法走不通，继续死磕与换解法需要判断';
  }
  if (has('交接') || has('任期')) {
    return '临时权力与退出边界需要同时明确';
  }
  if (has('弱势')) {
    return '实力不占优，正面硬拼与保存实力需要选择';
  }
  if (has('自尊')) {
    return '尊严受到挑战，反击与守住边界需要分寸';
  }
  if (has('策略') && has('资源')) {
    return '长期目标与有限资源冲突，节奏与投入需要排序';
  }
  if (has('长期') && (has('等待') || has('策略'))) {
    return '短期压力与长期策略冲突，难在是否继续等待';
  }
  if (has('时机')) {
    return '时机不确定，提前行动与继续等待都有成本';
  }
  if (has('风险') && has('团队')) {
    return '群体推进高风险决定，反对与退出都需要方法';
  }
  if (has('风险')) {
    return '收益与风险不对称，进与退都需要先算清代价';
  }
  if (has('理念')) {
    return '与合作方理念分歧，继续投入还是止损难决';
  }
  if (has('冲突')) {
    return '关系冲突升级，硬碰与退让都有代价';
  }
  if (has('分歧')) {
    return '与合作方理念分歧，继续投入还是止损难决';
  }
  if (has('去留') || has('方向')) {
    return '面对方向与去留的取舍，时机难定';
  }
  if (has('成长')) {
    return '能力提升与短期结果冲突，训练与变现需要排序';
  }
  if (has('逆境') || has('失败')) {
    return '处在低谷或瓶颈，继续坚持还是调整方向难定';
  }
  return lowPrecision
    ? '描述较简略，核心矛盾尚待厘清'
    : '处境中的取舍相互牵制，需要先厘清边界与目标';
}

function detectGoal(text: string): string {
  if (/升职|晋升|升迁/.test(text)) return '在保住位置的同时争取更大的空间';
  if (/何去何从|前途|将来|干什么|做什么|转行|换个方向/.test(text)) {
    return '找到一条适合自己、可持续走下去的方向';
  }
  if (/离开|辞职|退出|止损/.test(text)) return '控制损失，并为下一步保留选择';
  if (/继续|留下/.test(text)) return '判断是否值得继续投入';
  if (/保|稳/.test(text)) return '稳住基本盘，不被局势推着走';
  return '在不失控的前提下找到可执行的下一步';
}

function optionsFor(scenario: Scenario): string[] {
  switch (scenario) {
    case '职场':
      return ['隐忍蓄势', '主动交涉', '抽身止损'];
    case '人际':
      return ['修复沟通', '设定边界', '体面退出'];
    case '学业':
      return ['调整方法', '保持节奏', '重新选向'];
    case '创业':
      return ['收缩验证', '引入同盟', '及时止损'];
    default:
      return ['继续当前路径', '转向新方向', '先小步验证'];
  }
}

function buildSummary(
  scenario: Scenario,
  conflict: string,
  goal: string,
  options: string[],
): string {
  const summary = `你在${scenario}情境中，核心矛盾是${conflict}。你的诉求是${goal}，可考虑的方向有${options.join('、')}。`;
  return summary.length > 100 ? `${summary.slice(0, 98)}…` : summary;
}

interface MatchOutcome {
  cases: MatchedCase[];
  lowMatch: boolean;
  lowMatchNote?: string;
  matchScore: number;
}

// 专业领域红线：不给确定性方案，但给出贴切的边界说明而非空泛兜底
const DOMAIN_LOW_MATCH_NOTES: Array<[string, string]> = [
  ['理财', '理财投资属于专业金融领域，这里不提供具体方案；以下通用历史逻辑，供你搭建自己的决策框架。'],
  ['隐私', '隐私与信息安全问题建议优先走平台投诉、监管举报与法律途径；以下通用历史逻辑供参考。'],
];

function matchCases(
  text: string,
  scenario: Scenario,
  books: string[] | undefined,
  threshold: number,
  cues: SemanticCues,
): MatchOutcome {
  const selectedBooks = books && books.length > 0 ? books : undefined;
  const pool = selectedBooks
    ? CASES.filter((c) => selectedBooks.includes(c.book))
    : CASES;
  const ranked = pool
    .map((c) => {
      const literalTags = c.tags.filter((tag) => text.includes(tag));
      const impliedTags = c.tags.filter(
        (tag) => !text.includes(tag) && cues.tags.has(tag),
      );
      const hitTags = new Set([...literalTags, ...impliedTags]);
      const specificHits = [...hitTags].filter(
        (tag) => !GENERIC_TAGS.has(tag),
      ).length;
      const genericHits = hitTags.size - specificHits;
      const scenarioBonus = c.scenario === scenario ? 5 : 0;
      // 单条模糊描述会扩展出多个标签，限制加权上限，避免分数虚高
      const score = Math.min(
        96,
        c.baseScore +
          Math.min(3, specificHits) * 7 +
          Math.min(2, genericHits) * 2 +
          scenarioBonus,
      );
      return {
        record: c,
        score,
        hits: hitTags.size,
        specificHits,
      };
    })
    .filter((entry) => entry.specificHits > 0)
    .filter((entry) => !entry.record.guard || entry.record.guard.test(text))
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.hits - a.hits ||
        b.record.baseScore - a.record.baseScore,
    );

  // 爱情语境下优先返回亲密关系案例，避免“关系/冲突”等泛化标签把债务、家族案例抬到前面
  const romanceContext =
    cues.tags.has('婚恋') || cues.tags.has('伴侣') || cues.tags.has('恋爱');
  const familyPersuasion =
    /父母|爸妈|长辈|家长/.test(text) &&
    /反对|不同意|说服|接受|同意|认可/.test(text);
  const familyConflict =
    /家人|婆家|婆婆|岳父母|公婆|婆媳/.test(text) &&
    /矛盾|冲突|闹僵|不合|分歧|同住/.test(text);
  const allowFamilyCase = (entry: (typeof ranked)[number]) => {
    const similarity = entry.record.similarity.join('');
    if (familyPersuasion) {
      return (
        entry.record.tags.includes('长辈') || /长辈|父母/.test(similarity)
      );
    }
    if (familyConflict) return /家人|父母|长辈/.test(similarity);
    return false;
  };
  const romanceCount = ranked.filter((entry) =>
    entry.record.tags.some((tag) => ROMANCE_TAGS.has(tag)),
  ).length;
  // 婆媳/夹缝调解语境优先返回家庭调解类案例，避免被婚恋案例挤占
  const familyMediation =
    /婆媳|婆婆|岳父母|公婆|婆家|夹在中间|两头为难/.test(text) &&
    /矛盾|冲突|吵架|闹僵|不合|分歧|同住|为难/.test(text);
  const mediationPool = ranked.filter(
    (entry) =>
      entry.record.tags.includes('调解') ||
      entry.record.tags.includes('长辈') ||
      /家人|父母|长辈/.test(entry.record.similarity.join('')),
  );
  const cityContext = CITY_CHOICE.test(text);
  const cityPool = ranked.filter((entry) =>
    entry.record.tags.includes('城市去留'),
  );
  const visible =
    familyMediation && mediationPool.length > 0
      ? mediationPool
      : cityContext && cityPool.length > 0
        ? cityPool
        : romanceContext && romanceCount >= 2
          ? ranked.filter(
              (entry) =>
                entry.record.tags.some((tag) => ROMANCE_TAGS.has(tag)) ||
                allowFamilyCase(entry),
            )
          : ranked;

  const scopeLabel = selectedBooks
    ? selectedBooks.length === 1
      ? `《${selectedBooks[0]}》`
      : `所选 ${selectedBooks.length} 部典籍`
    : '';
  const prefix = scopeLabel ? `在${scopeLabel}范围内，` : '';

  if (selectedBooks && pool.length === 0) {
    return {
      cases: [],
      lowMatch: true,
      lowMatchNote: `${prefix}暂未收录标注案例，先提供通用历史逻辑参考；可调整参考范围或改用全库检索。`,
      matchScore: 48,
    };
  }

  if (visible.length === 0 || visible[0].score < threshold) {
    const domainNote = DOMAIN_LOW_MATCH_NOTES.find(([tag]) =>
      cues.tags.has(tag),
    )?.[1];
    return {
      cases: [],
      lowMatch: true,
      lowMatchNote:
        domainNote ??
        (selectedBooks
          ? `${prefix}未找到高度匹配的历史案例，将提供通用历史逻辑参考。`
          : '暂无高度匹配的历史案例，将提供通用历史逻辑参考。'),
      matchScore: visible[0]?.score ?? 48,
    };
  }

  const cases = visible.slice(0, CONFIG.caseCount).map((entry) => ({
    ...entry.record,
    score: entry.score,
  }));
  const note =
    cases.length < CONFIG.caseCount
      ? `${prefix}仅匹配到 ${cases.length} 则高度相关案例，未强行凑数。`
      : undefined;

  return {
    cases,
    lowMatch: false,
    lowMatchNote: note,
    matchScore: cases[0].score,
  };
}

function buildAdvices(cases: MatchedCase[]): AdviceItem[] {
  if (cases.length === 0) {
    return [
      {
        priority: 1,
        title: '先补齐三张清单',
        text: '写下你能决定、能影响、只能接受的三类事项，以及三个月内必须守住的一条底线。',
        caseRef: null,
      },
      {
        priority: 2,
        title: '做一次低成本试探',
        text: '选一件可逆的小事验证对方的态度与局势走向，用结果替代猜测。',
        caseRef: null,
      },
      {
        priority: 3,
        title: '预设退出与复盘条件',
        text: '提前写下止损线和复盘日期，避免在情绪高点做不可逆的决定。',
        caseRef: null,
      },
    ];
  }

  const advices: AdviceItem[] = cases
    .slice(0, CONFIG.adviceCount)
    .map((c, index) => ({
      priority: index + 1,
      title: c.adviceTitle,
      text: c.advice,
      caseRef: index,
    }));

  const extras = [
    {
      title: '先做一次低成本试探',
      text: '用一次具体协作验证对方的真实态度：选一件可逆的小事提出你的边界，观察对方是否愿意调整，再决定是否加码。',
    },
    {
      title: '设一个复盘节点',
      text: '给自己定一个明确期限（例如两周），到期只按事实复盘：哪些信号变了，哪些投入已沉没，下一步最小可行动作是什么。',
    },
  ];

  let extraIndex = 0;
  while (advices.length < CONFIG.adviceCount) {
    const extra = extras[extraIndex % extras.length];
    advices.push({
      priority: advices.length + 1,
      title: extra.title,
      text: extra.text,
      caseRef: 0,
    });
    extraIndex += 1;
  }

  return advices;
}

const PRIVACY_ADVICES: AdviceItem[] = [
  {
    priority: 1,
    title: '先固定证据',
    text: '截图保存泄露来源、骚扰电话与短信记录，按时间线整理；证据是后续投诉与报案的基础。',
    caseRef: null,
  },
  {
    priority: 2,
    title: '收紧信息入口',
    text: '修改重要账号密码并开启双重验证，关闭App非必要权限（麦克风、通讯录、定位），注销不再使用的账号。',
    caseRef: null,
  },
  {
    priority: 3,
    title: '走正规渠道维权',
    text: '向12321网络不良与垃圾信息举报受理中心和相关平台投诉；涉及诈骗或财产损失，立即报警。',
    caseRef: null,
  },
];

const CARE_NOTE =
  '提示：历史经验可作参考，但若情绪困扰持续或加重，请优先寻求专业心理支持（全国统一心理援助热线 12356，24 小时）。';

export function analyzeSituation(
  text: string,
  options: { books?: string[]; followUps: number; lowPrecision: boolean },
): AnalysisResult {
  const cues = collectCues(text);
  const scenario = detectScenario(text, cues);
  const conflict = detectConflict(text, options.lowPrecision, cues);
  const goal = detectGoal(text);
  const choices = optionsFor(scenario);
  const match = matchCases(
    text,
    scenario,
    options.books,
    CONFIG.matchThreshold,
    cues,
  );

  // 跳过补充说明时仍给案例参考，但压低展示分，避免信息不足却显示高匹配
  const matchScore = options.lowPrecision
    ? Math.min(match.matchScore, 70)
    : match.matchScore;

  return {
    kind: 'result',
    id: `YWJ-${Date.now().toString(36).toUpperCase()}`,
    mode: 'local',
    situation: text,
    books: options.books,
    lowMatch: match.lowMatch,
    lowMatchNote: match.lowMatchNote,
    lowPrecision: options.lowPrecision,
    tags: {
      scenario,
      conflict,
      difficulty: options.lowPrecision
        ? '当前描述较简略，判断精度有限，需要边行动边补充信息。'
        : scenario === '学业'
          ? '专业与行业前景变化快，继续投入与及时转向都有成本，难在判断时机。'
          : '主动行动可能引发反弹，继续等待也有成本，难在时机与尺度。',
      goal,
      options: choices,
    },
    summary: buildSummary(scenario, conflict, goal, choices),
    cases: match.cases,
    genericLogic: GENERIC_LOGIC,
    advices:
      match.cases.length === 0 && cues.tags.has('隐私')
        ? PRIVACY_ADVICES
        : buildAdvices(match.cases),
    disclaimer: DISCLAIMER,
    careNote: /抑郁|焦虑症|惊恐发作|情绪崩溃/.test(text) ? CARE_NOTE : undefined,
    matchScore,
    createdAt: Date.now(),
  };
}

export async function distillExperience(result: AnalysisResult): Promise<string> {
  await sleep(750);
  if (result.cases.length > 0) {
    const best = [...result.cases].sort((a, b) => b.score - a.score)[0];
    return best.coreExperience;
  }
  return '先辨清局势，再决定进退。';
}

function pathNames(result: AnalysisResult): string[] {
  const scenario = result.tags.scenario;
  if (scenario === '职场') return ['隐忍蓄势', '主动交涉', '抽身止损'];
  if (scenario === '人际') return ['修复沟通', '设定边界', '体面退出'];
  if (scenario === '创业') return ['收缩验证', '引入同盟', '及时止损'];
  if (scenario === '学业') return ['调整方法', '保持节奏', '重新选向'];
  return ['维持现状', '转向新方向', '小步验证'];
}

export async function generateReport(result: AnalysisResult): Promise<Report> {
  await sleep(950);
  const names = pathNames(result);
  const sampleBase = 8 + result.cases.length * 2;
  const rates = [
    Math.min(68, 52 + result.cases.length * 4),
    46,
    38,
  ];

  const risks: ReportRisk[] = result.cases.map((c, index) => ({
    title: CASE_RISK_TITLES[c.id] ?? `${c.person}案例的警示`,
    text: c.lesson,
    caseRef: index,
  }));

  let genericIndex = 0;
  while (risks.length < 3 && genericIndex < GENERIC_LOGIC.length) {
    const item = GENERIC_LOGIC[genericIndex];
    risks.push({ title: item.title, text: item.text, caseRef: null });
    genericIndex += 1;
  }

  const fallback = (index: number) =>
    result.advices[index]?.text ?? '把决定拆成可逆的小步骤，先验证再投入。';

  return {
    paths: names.map((name, index) => ({
      name,
      rate: rates[index],
      sample: `样本 ${sampleBase + index * 3} 例`,
    })),
    risks: risks.slice(0, 3),
    phases: [
      {
        label: '短期',
        horizon: '1–2 周',
        items: [
          fallback(0),
          '把关键沟通与决定留痕，先建立可核查的事实记录。',
        ],
      },
      {
        label: '中期',
        horizon: '1–3 个月',
        items: [
          fallback(1),
          '每两周做一次事实复盘：只记录变化与偏差，不重复情绪。',
        ],
      },
      {
        label: '长期',
        horizon: '6 个月以上',
        items: [
          fallback(2),
          '保留一条可退出的路径，不把所有筹码押在一次判断上。',
        ],
      },
    ],
    generatedAt: Date.now(),
  };
}

const FEEDBACK_KEY = 'ywj.feedback.v1';

export async function submitFeedback(
  entry: Omit<FeedbackEntry, 'createdAt'>,
): Promise<void> {
  await sleep(320);
  try {
    const raw = window.localStorage.getItem(FEEDBACK_KEY);
    const list: FeedbackEntry[] = raw ? JSON.parse(raw) : [];
    list.push({ ...entry, createdAt: Date.now() });
    window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list.slice(-100)));
  } catch {
    // 本地演示模式下允许静默失败，不影响反馈交互
  }
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildReportMarkdown(
  result: AnalysisResult,
  experience: string | null,
  report: Report,
): string {
  const lines: string[] = [
    '# 以史为鉴 · 深度决策报告',
    '',
    `> 检索编号：${result.id}　生成时间：${formatDate(report.generatedAt)}`,
    '',
    '## 处境核心总结',
    '',
    result.summary,
    '',
    `- 场景类型：${result.tags.scenario}`,
    `- 核心矛盾：${result.tags.conflict}`,
    `- 决策难点：${result.tags.difficulty}`,
    `- 核心诉求：${result.tags.goal}`,
    `- 可选方向：${result.tags.options.join('、')}`,
    '',
  ];

  if (experience) {
    lines.push('## 一条核心经验', '', `**${experience}**`, '');
  }

  lines.push('## 历史相似案例', '');
  if (result.cases.length === 0) {
    lines.push('暂无高度匹配的历史案例，以下为通用历史逻辑参考：', '');
    result.genericLogic.forEach((item, index) => {
      lines.push(`${index + 1}. **${item.title}**：${item.text}`);
    });
  } else {
    result.cases.forEach((c, index) => {
      lines.push(
        `### ${index + 1}. ${c.name}`,
        '',
        `- 出处：${c.citation}（${c.book} · ${c.chapter}）`,
        `- 相似点：${c.similarity.join('；')}`,
        `- 应对与结局：${c.actionAndOutcome}`,
        `- 启示：${c.lesson}`,
        '',
      );
    });
  }

  lines.push('## 落地行动建议', '');
  result.advices.forEach((advice) => {
    const basis =
      advice.caseRef !== null && result.cases[advice.caseRef]
        ? `案例 ${advice.caseRef + 1}「${result.cases[advice.caseRef].person}」`
        : '通用历史逻辑';
    lines.push(
      `${advice.priority}. **${advice.title}**：${advice.text}（逻辑依据：${basis}）`,
    );
  });

  lines.push('', '## 不同应对路径的历史胜率', '', '| 路径 | 胜率 | 样本 |', '| --- | --- | --- |');
  report.paths.forEach((path) => {
    lines.push(`| ${path.name} | ${path.rate}% | ${path.sample} |`);
  });
  lines.push('', '> 口径：同类历史案例成败比例，仅作参照，不代表个体结果。', '');

  lines.push('## 关键风险点', '');
  report.risks.forEach((risk, index) => {
    lines.push(`${index + 1}. **${risk.title}**：${risk.text}`);
  });

  lines.push('', '## 分阶段行动步骤', '');
  report.phases.forEach((phase) => {
    lines.push(`### ${phase.label} · ${phase.horizon}`, '');
    phase.items.forEach((item) => lines.push(`- ${item}`));
    lines.push('');
  });

  lines.push('## 免责说明', '', result.disclaimer, '');

  return lines.join('\n');
}

export function downloadText(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
