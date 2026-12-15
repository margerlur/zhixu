window.GAOSHU_BANK = {
 "knowledge": [
  {
   "id": "limit-basic",
   "topic": "limit",
   "title": "极限：精确定义与逐项解释",
   "definition": "设 f:D→ℝ，a 是 D 的聚点（a 的任意去心邻域内都有 D 中的点，a 不一定属于 D）。称 lim(x→a)f(x)=L，是指：∀ε>0，∃δ>0，使得对每个 x∈D，只要 0<|x−a|<δ，就有 |f(x)−L|<ε。δ 可以依赖 ε，但不能随着被检验的 x 改变。",
   "explanation": "“∀ε>0”：别人给出任意小的输出误差；“∃δ>0”：我们都能找到一个输入范围；“对每个 x∈D”：这个范围内所有定义域中的点都要满足；“0<|x−a|”：只研究附近，不要求 x=a；“|x−a|<δ”：输入足够靠近 a；“|f(x)−L|<ε”：输出一定落在指定误差内。不能只检查几个点，也不能把“存在某个 ε”当成“任意 ε”。\n补充：在 a 的左右两侧附近均有定义时，有限双侧极限存在，当且仅当有限左、右极限都存在且相等。右侧定义使用 0<x−a<δ，左侧使用 −δ<x−a<0；不能把一个方向的结果当成双侧结果。",
   "example": "例：f(x)=2x，D=ℝ，a=1，L=2。任给 ε>0，选择 δ=ε/2。对任意 x∈ℝ，若 0<|x−1|<δ，则 |f(x)−2|=|2x−2|=2|x−1|<2δ=ε，所以极限为2。比如 ε=0.1 时 δ=0.05；这只是数值说明，证明必须对任意 ε 成立。\n反例：f(x)=−1（x<0）、f(x)=1（x>0），在0处左极限为−1、右极限为1，因此双侧极限不存在。无论怎样定义 f(0)，都不能改变这个结论。\n不要混淆：若 g(x)=2x（x≠1），g(1)=99，则 lim(x→1)g(x)=2，而 g(1)=99。极限不由点上的单个函数值决定；连续还需极限等于该点函数值。\n方向练习例：p(x)=x+2（x<0），p(x)=2x+2（x>0），p(0)=9。左右趋近0都得到2，因此双侧极限为2，但函数在0处不连续。",
   "source": "原创讲解；标准依据：实函数有限极限的 ε–δ 定义、左右极限判别与连续性定义。非教材全文知识库。 本次补充参考：OpenStax及其内容贡献者，Calculus Volume 1，2.5 The Precise Definition of a Limit；https://openstax.org/books/calculus-volume-1/pages/2-5-the-precise-definition-of-a-limit；查阅2026-09-29。新增中文补充按CC BY-NC-SA 4.0提供；不是官方翻译或背书。",
   "parts": [
    {
     "formal": "∀ε>0",
     "meaning": "每一个正的输出误差要求，不管多小，都必须能处理。",
     "example": "任给 ε，而不是只选 ε=0.1。"
    },
    {
     "formal": "∃δ>0",
     "meaning": "收到 ε 后给出一个正的输入范围，不能等看到 x 后再改变它。",
     "example": "对 f(x)=2x 取 δ=ε/2。"
    },
    {
     "formal": "∀x∈D，0<|x−a|<δ",
     "meaning": "定义域内，所有与 a 不同但距离足够近的 x 都要检查。",
     "example": "a=1 时要求 0<|x−1|<ε/2。"
    },
    {
     "formal": "|f(x)−L|<ε",
     "meaning": "这些点的输出都满足事先给出的误差要求。",
     "example": "|2x−2|=2|x−1|<ε。"
    }
   ],
   "references": [
    {
     "title": "OpenStax · Calculus Volume 1 · 2.5 The Precise Definition of a Limit",
     "url": "https://openstax.org/books/calculus-volume-1/pages/2-5-the-precise-definition-of-a-limit",
     "accessedAt": "2026-09-29",
     "license": "CC BY-NC-SA 4.0",
     "licenseUrl": "https://creativecommons.org/licenses/by-nc-sa/4.0/"
    }
   ],
   "kind": "card"
  },
  {
   "id": "derivative-power",
   "topic": "derivative",
   "title": "导数：某一点的变化快慢",
   "definition": "f′(a)=lim(h→0)[f(a+h)−f(a)]/h（极限存在时）。\n补充定理：函数在内点 a 可导，则在 a 连续；连续不一定可导。通常的导数必须是有限实数，差商趋于无穷不算有限导数存在。",
   "explanation": "先看一小段的平均变化率，再把这一段缩短，就得到这一点的变化率，也是切线斜率。\n连续只要求函数值能接上；可导还要求左右差商趋向同一个有限值。尖角处即使没有断开，也可能没有导数。",
   "example": "f(x)=x²：[ (a+h)²−a² ]/h=2a+h（h≠0），令 h→0 得 f′(a)=2a。例如在 a=3 时斜率为6。\n反例：q(x)=|x−2| 在2处连续。差商 |h|/h 在 h<0 时为−1、h>0 时为1，所以 q′(2) 不存在。证明可导推出连续：f(x)−f(a)=[(f(x)−f(a))/(x−a)](x−a)，两因子分别趋向有限的 f′(a) 和0，乘积趋向0。",
   "source": "原创讲解；标准依据：导数定义与幂函数求导法则。非教材全文知识库。 本次补充参考：OpenStax及其内容贡献者，Calculus Volume 1，3.2 The Derivative as a Function；https://openstax.org/books/calculus-volume-1/pages/3-2-the-derivative-as-a-function；查阅2026-09-29。新增中文补充按CC BY-NC-SA 4.0提供；不是官方翻译或背书。",
   "parts": [
    {
     "formal": "可导 ⇒ 连续",
     "meaning": "在内点有有限导数，就不会在该点发生函数值断裂。",
     "example": "f(x)=x² 在3处可导，因而也连续。"
    },
    {
     "formal": "连续 ⇏ 可导",
     "meaning": "函数连得上，并不保证左右斜率一致。",
     "example": "q(x)=|x−2| 在2处连续，左右差商分别为−1和1，不可导。"
    }
   ],
   "references": [
    {
     "title": "OpenStax · Calculus Volume 1 · 3.2 The Derivative as a Function",
     "url": "https://openstax.org/books/calculus-volume-1/pages/3-2-the-derivative-as-a-function",
     "accessedAt": "2026-09-29",
     "license": "CC BY-NC-SA 4.0",
     "licenseUrl": "https://creativecommons.org/licenses/by-nc-sa/4.0/"
    }
   ],
   "kind": "card"
  },
  {
   "id": "integral-power",
   "topic": "integral",
   "title": "积分：累积与原函数",
   "definition": "若 F′(x)=f(x)，则 ∫f(x)dx=F(x)+C。在 f 连续时，∫[a,b]f(x)dx=F(b)−F(a)。\n补充：若 f 在 [a,b] 连续，G(x)=∫[a,x]f(t)dt，则 G′(x)=f(x)，a<x<b。若可导的 u(x) 取值在 (a,b)，则 d/dx∫[a,u(x)]f(t)dt=f(u(x))u′(x)。",
   "explanation": "不定积分寻找原函数，所以要写任意常数 C；定积分计算有方向的累积量，可用原函数在上下限的差。\n上限是变量时，积分的值随它改变，成为一个函数；上限每移动一点所增加的累积量由该处的 f 决定。上限若是 u(x)，还要乘上限的变化率 u′(x)。这里使用连续性作为充分条件，不能推成“所有可积函数都处处满足此求导公式”。",
   "example": "∫2x dx=x²+C，因为 (x²+C)′=2x。于是 ∫[0,2]2x dx=2²−0²=4。\n例：G(x)=∫[0,x](t²+1)dt=x³/3+x，故 G′(x)=x²+1。若 H(x)=∫[0,x²](t²+1)dt=x⁶/3+x²，则 H′(x)=2x⁵+2x=(x⁴+1)·2x；漏乘2x就会出错。",
   "source": "原创讲解；标准依据：原函数定义与微积分基本定理（连续函数情形）。非教材全文知识库。 本次补充参考：OpenStax及其内容贡献者，Calculus Volume 1，5.3 The Fundamental Theorem of Calculus；https://openstax.org/books/calculus-volume-1/pages/5-3-the-fundamental-theorem-of-calculus；查阅2026-09-29。新增中文补充按CC BY-NC-SA 4.0提供；不是官方翻译或背书。",
   "parts": [
    {
     "formal": "G′(x)=f(x)",
     "meaning": "被积函数连续时，累积到当前位置的变化率就是该处函数值。",
     "example": "∫[0,x](t²+1)dt 的导数为 x²+1。"
    },
    {
     "formal": "f(u(x))u′(x)",
     "meaning": "变上限是复合函数时，同时使用链式法则。",
     "example": "上限为 x² 时，结果为 (x⁴+1)·2x。"
    }
   ],
   "references": [
    {
     "title": "OpenStax · Calculus Volume 1 · 5.3 The Fundamental Theorem of Calculus",
     "url": "https://openstax.org/books/calculus-volume-1/pages/5-3-the-fundamental-theorem-of-calculus",
     "accessedAt": "2026-09-29",
     "license": "CC BY-NC-SA 4.0",
     "licenseUrl": "https://creativecommons.org/licenses/by-nc-sa/4.0/"
    }
   ],
   "kind": "card"
  },
  {
   "id": "equivalent-infinitesimal",
   "topic": "limit",
   "title": "等价无穷小：替换前先看运算",
   "definition": "在同一趋近过程中，β在充分靠近目标点时非零，且 α/β→1，称 α 与 β 等价。这里讨论 α、β 都趋于0的情形。",
   "explanation": "乘除式可在相应因子非零、比值关系成立时使用等价替换；相减会消去主项，不能逐项机械替换。三角函数的小量公式使用弧度。",
   "example": "当 x→0：sin x∼x，1−cos x∼x²/2，所以 (1−cos x)/x²→1/2。反例：sin x−x 不能把 sin x 替换为 x 后说原式恒为0；事实上 (sin x−x)/x³→−1/6。",
   "source": "本项目自编数学讲解与例子；主题对应同济大学慕课（一）第三讲。只核对公开大纲，未读取该讲视频或教材正文，不作为同济原文引用。课程：https://www.icourse163.org/course/TONGJI-53004",
   "parts": [],
   "references": [
    {
     "title": "同济大学 · 高等数学（一） · （一）第三讲",
     "url": "https://www.icourse163.org/course/TONGJI-53004",
     "scope": "一元函数极限、连续、导数、微分及其应用",
     "textbook": "课程参考资料列出同济《高等数学》第八版及第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    }
   ],
   "kind": "card"
  },
  {
   "id": "lhopital-zero",
   "topic": "limit",
   "title": "洛必达法则：先检查0/0条件",
   "definition": "本卡只给0/0型的一个充分条件：f、g在 a 的某个去心邻域可导，g及g′在那里非零，f(x)→0、g(x)→0，且 f′(x)/g′(x)→有限实数L，则 f(x)/g(x)→L。单侧极限只要求对应一侧条件。",
   "explanation": "先确认未定式，再分别对分子、分母求导；不是对整个分式求导。若条件不满足，不能引用此卡。∞/∞型有另外的条件，本卡没有展开。",
   "example": "x→0 时 (e^x−1)/x 是0/0型；分母导数为1，分子导数为 e^x，其比值趋于1，故原极限为1。不能对 (x+1)/x 在0附近套0/0法则：分子不趋于0。",
   "source": "本项目自编数学讲解与例子；主题对应同济大学慕课（一）第八讲。只核对公开大纲，未读取该讲视频或教材正文，不作为同济原文引用。课程：https://www.icourse163.org/course/TONGJI-53004",
   "parts": [],
   "references": [
    {
     "title": "同济大学 · 高等数学（一） · （一）第八讲",
     "url": "https://www.icourse163.org/course/TONGJI-53004",
     "scope": "一元函数极限、连续、导数、微分及其应用",
     "textbook": "课程参考资料列出同济《高等数学》第八版及第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    }
   ],
   "kind": "card"
  },
  {
   "id": "mean-value",
   "topic": "derivative",
   "title": "拉格朗日中值定理：平均变化率对应某点导数",
   "definition": "若 a<b，f 在闭区间[a,b]连续、在开区间(a,b)可导，则存在 c∈(a,b)，使 f′(c)=[f(b)−f(a)]/(b−a)。",
   "explanation": "整个区间的平均变化率，等于区间内部至少一点的瞬时变化率。端点只要求连续，内部必须可导。当 f(a)=f(b) 时，结论成为存在 c 使 f′(c)=0，这就是罗尔定理的情形。",
   "example": "f(x)=x²，区间[1,3]的平均变化率为(9−1)/2=4，f′(c)=2c=4，得到 c=2。反例：|x| 在[-1,1]连续但在0不可导；平均变化率为0，而其他点导数是±1，不能用该定理。",
   "source": "本项目自编数学讲解与例子；主题对应同济大学慕课（一）第七讲。只核对公开大纲，未读取该讲视频或教材正文，不作为同济原文引用。课程：https://www.icourse163.org/course/TONGJI-53004",
   "parts": [],
   "references": [
    {
     "title": "同济大学 · 高等数学（一） · （一）第七讲",
     "url": "https://www.icourse163.org/course/TONGJI-53004",
     "scope": "一元函数极限、连续、导数、微分及其应用",
     "textbook": "课程参考资料列出同济《高等数学》第八版及第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    }
   ],
   "kind": "card"
  },
  {
   "id": "taylor-local",
   "topic": "derivative",
   "title": "泰勒展开：近似必须带误差范围",
   "definition": "一个便于使用的充分条件：f 在 a 附近具有连续的三阶导数，则二阶泰勒公式为 f(x)=f(a)+f′(a)(x−a)+f″(a)(x−a)²/2+f‴(ξ)(x−a)³/6，ξ位于 a 与 x 之间（x≠a）。",
   "explanation": "函数值、一阶导数和二阶导数决定局部二次近似；剩下的部分是误差，不能把近似当恒等式。",
   "example": "对 e^x 在0处展开：e^x=1+x+x²/2+e^ξ x³/6。若 |x|≤1，则误差绝对值≤e|x|³/6。例如 x=0.1 时近似为1.105，误差不超过 e×0.001/6。",
   "source": "本项目自编数学讲解与例子；主题对应同济大学慕课（一）第八讲。只核对公开大纲，未读取该讲视频或教材正文，不作为同济原文引用。课程：https://www.icourse163.org/course/TONGJI-53004",
   "parts": [],
   "references": [
    {
     "title": "同济大学 · 高等数学（一） · （一）第八讲",
     "url": "https://www.icourse163.org/course/TONGJI-53004",
     "scope": "一元函数极限、连续、导数、微分及其应用",
     "textbook": "课程参考资料列出同济《高等数学》第八版及第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    }
   ],
   "kind": "card"
  },
  {
   "id": "substitution",
   "topic": "integral",
   "title": "换元积分：微分与上下限一起换",
   "definition": "若 f 在包含φ([a,b])的区间连续，φ在[a,b]连续可导，则 ∫[a,b]f(φ(x))φ′(x)dx=∫[φ(a),φ(b)]f(u)du。",
   "explanation": "找出复合函数内部并令它为u，同时替换微分和积分上下限。上述定积分公式不要求φ单调，但必须满足给出的连续性和可导条件。",
   "example": "∫[0,1]2x cos(x²)dx，令 u=x²、du=2x dx，上下限变为0和1；结果为 sin1（角度为弧度）。核对：sin(x²)的导数为2x cos(x²)。",
   "source": "本项目自编数学讲解与例子；主题对应同济大学慕课（二）第二讲与第五讲。只核对公开大纲，未读取该讲视频或教材正文，不作为同济原文引用。课程：https://www.icourse163.org/course/TONGJI-217012",
   "parts": [],
   "references": [
    {
     "title": "同济大学 · 高等数学（二） · （二）第二讲与第五讲",
     "url": "https://www.icourse163.org/course/TONGJI-217012",
     "scope": "不定积分、定积分及其应用、常微分方程",
     "textbook": "课程参考资料列出同济《高等数学》第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    }
   ],
   "kind": "card"
  },
  {
   "id": "integration-parts",
   "topic": "integral",
   "title": "分部积分：把乘积求导反过来用",
   "definition": "若 u、v 在[a,b]连续可导，则 ∫[a,b]u(x)v′(x)dx=[u(x)v(x)](a到b)−∫[a,b]u′(x)v(x)dx。不定积分形式为∫u dv=uv−∫v du，原函数最终要加常数C。",
   "explanation": "通常让求导后更简单的因子做u，容易积分的部分做dv；把乘积项和剩余积分一起保留。",
   "example": "∫[0,1]x e^x dx：取 u=x、dv=e^x dx，得到[x e^x](0到1)−∫[0,1]e^x dx=e−(e−1)=1。反查原函数 (x−1)e^x 的导数为x e^x。",
   "source": "本项目自编数学讲解与例子；主题对应同济大学慕课（二）第二讲与第五讲。只核对公开大纲，未读取该讲视频或教材正文，不作为同济原文引用。课程：https://www.icourse163.org/course/TONGJI-217012",
   "parts": [],
   "references": [
    {
     "title": "同济大学 · 高等数学（二） · （二）第二讲与第五讲",
     "url": "https://www.icourse163.org/course/TONGJI-217012",
     "scope": "不定积分、定积分及其应用、常微分方程",
     "textbook": "课程参考资料列出同济《高等数学》第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    }
   ],
   "kind": "card"
  },
  {
   "id": "tongji-mooc-guide",
   "topic": "reference",
   "title": "同济教材与官方慕课导航",
   "definition": "教材书目：同济大学数学科学学院主编《高等数学》第八版（上下册），以及同济大学数学系主编第七版（上下册），高等教育出版社。依据同济慕课（一）参考书目核实，尚未核对教材逐页正文与页码。",
   "explanation": "课程（一）：极限、连续、导数与微分；（二）：积分及常微分方程；（三）：空间解析几何、多元微分；（四）：重积分、曲线曲面积分、级数。这里已接入公开课程导航及六张自编讲解卡，不是整本教材或视频内容导入。部分课程需要登录/选课，是否免费以平台当时显示为准，本项目不会代购。",
   "example": "可在学习对话问“等价无穷小为什么不能随便相减”“洛必达需要什么条件”“换元积分怎么换上下限”。多元、微分方程和级数目前只有课程导航，没有新增对应讲解卡；请勿当作已完整覆盖。",
   "source": "公开课程书目与范围，核查2026-09-29；不是同济官方产品或背书。",
   "parts": [],
   "references": [
    {
     "title": "同济大学 · 高等数学（一）",
     "url": "https://www.icourse163.org/course/TONGJI-53004",
     "scope": "一元函数极限、连续、导数、微分及其应用",
     "textbook": "课程参考资料列出同济《高等数学》第八版及第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    },
    {
     "title": "同济大学 · 高等数学（二）",
     "url": "https://www.icourse163.org/course/TONGJI-217012",
     "scope": "不定积分、定积分及其应用、常微分方程",
     "textbook": "课程参考资料列出同济《高等数学》第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    },
    {
     "title": "同济大学 · 高等数学（三）",
     "url": "https://www.icourse163.org/course/TONGJI-284001",
     "scope": "空间解析几何、多元函数微分学",
     "textbook": "课程参考资料列出同济《高等数学》第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    },
    {
     "title": "同济大学 · 高等数学（四）",
     "url": "https://www.icourse163.org/course/TONGJI-1001569002",
     "scope": "重积分、曲线曲面积分、级数",
     "textbook": "课程参考资料列出同济《高等数学》第七版，上下册；高等教育出版社",
     "accessedAt": "2026-09-29",
     "scopeOfImport": "公开书目信息、课程范围和链接；未导入教材全文、视频或课后题",
     "license": "未取得全文转载许可；仅记录事实性元数据与外链"
    }
   ],
   "kind": "card"
  },
  {
   "id": "songhao-course-guide",
   "topic": "reference",
   "title": "宋浩 · 高等数学视频课程导航",
   "definition": "《高等数学》全程教学视频 2.0版【宋浩老师】，B站发布者“宋浩老师官方”。从宋浩数学网站的课程入口跳转并核对原发布页，2026-09-29查阅时选集显示149个视频。",
   "explanation": "公开分集目录包括函数与极限、连续、导数与微分、中值定理、洛必达法则、泰勒公式、不定积分与定积分、微分方程、空间解析几何、多元微分、重积分、曲线曲面积分和级数。这里只导入课程导航和范围，没有读取完整视频、字幕或讲义，不可声称已按宋浩原讲法解题。",
   "example": "可通过下面的课程链接查找“6 函数极限定义”“29 洛必达法则”“30 泰勒公式”“39 第一换元积分法”“41 分部积分法”等分集标题；标题中的序号不是网页分P号，勿据此猜测深层链接。",
   "source": "已读宋浩数学网站 https://songhaomath.com/ 与原发布课程 https://www.bilibili.com/video/BV1CAxaeHEeH/ 的标题、发布者、公开分集目录；查阅2026-09-29。页面注明“未经作者授权，禁止转载”。仅记录事实性元数据及外链，不复制讲授内容，不表示官方合作或背书。",
   "parts": [],
   "references": [
    {
     "title": "宋浩《高等数学》全程教学视频 2.0版（原发布页）",
     "url": "https://www.bilibili.com/video/BV1CAxaeHEeH/",
     "scope": "课程与分集目录；完整观看可能需要平台登录，以平台实际要求为准。"
    },
    {
     "title": "宋浩数学网站 · 课程入口",
     "url": "https://songhaomath.com/",
     "scope": "含视频和讲义入口；本项目未下载或转载讲义。"
    }
   ],
   "kind": "card"
  }
 ],
 "exercises": [
  {
   "id": "limit-1",
   "topic": "limit",
   "level": "基础",
   "prompt": "求 lim(x→1) (x²−1)/(x−1)。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "2"
    },
    {
     "id": "c",
     "text": "不存在"
    }
   ],
   "answer": "b",
   "explanation": "x≠1 时约去 x−1，得到 x+1；趋近1时结果为2。"
  },
  {
   "id": "limit-2",
   "topic": "limit",
   "level": "基础",
   "prompt": "求 lim(x→2) (3x+1)。",
   "choices": [
    {
     "id": "a",
     "text": "6"
    },
    {
     "id": "b",
     "text": "3"
    },
    {
     "id": "c",
     "text": "7"
    }
   ],
   "answer": "c",
   "explanation": "多项式连续，直接代入：3×2+1=7。"
  },
  {
   "id": "derivative-1",
   "topic": "derivative",
   "level": "基础",
   "prompt": "f(x)=x²，求 f′(3)。",
   "choices": [
    {
     "id": "a",
     "text": "6"
    },
    {
     "id": "b",
     "text": "9"
    },
    {
     "id": "c",
     "text": "3"
    }
   ],
   "answer": "a",
   "explanation": "幂函数求导得到 f′(x)=2x，代入3得到6。"
  },
  {
   "id": "derivative-2",
   "topic": "derivative",
   "level": "基础",
   "prompt": "f(x)=x³，求 f′(2)。",
   "choices": [
    {
     "id": "a",
     "text": "8"
    },
    {
     "id": "b",
     "text": "12"
    },
    {
     "id": "c",
     "text": "6"
    }
   ],
   "answer": "b",
   "explanation": "f′(x)=3x²，代入2得到3×4=12。"
  },
  {
   "id": "integral-1",
   "topic": "integral",
   "level": "基础",
   "prompt": "求定积分 ∫[0,2] 2x dx。",
   "choices": [
    {
     "id": "a",
     "text": "2"
    },
    {
     "id": "b",
     "text": "8"
    },
    {
     "id": "c",
     "text": "4"
    }
   ],
   "answer": "c",
   "explanation": "2x 的原函数为 x²，上下限相减：2²−0²=4。"
  },
  {
   "id": "integral-2",
   "topic": "integral",
   "level": "基础",
   "prompt": "求定积分 ∫[0,3] 2 dx。",
   "choices": [
    {
     "id": "a",
     "text": "6"
    },
    {
     "id": "b",
     "text": "3"
    },
    {
     "id": "c",
     "text": "9"
    }
   ],
   "answer": "a",
   "explanation": "常数2的原函数为2x，计算2×3−2×0=6。"
  },
  {
   "id": "supp-limit-01",
   "topic": "limit",
   "level": "基础",
   "prompt": "求 $\\lim_{x\\to0^-}\\frac{|x|}{x}$。",
   "choices": [
    {
     "id": "a",
     "text": "-1"
    },
    {
     "id": "b",
     "text": "0"
    },
    {
     "id": "c",
     "text": "1"
    },
    {
     "id": "d",
     "text": "2"
    }
   ],
   "answer": "a",
   "explanation": "在 $x<0$ 时 $|x|=-x$，故左侧比值恒为 $-1$。"
  },
  {
   "id": "supp-limit-02",
   "topic": "limit",
   "level": "基础",
   "prompt": "设 $f(x)=-1$（$x<0$），$f(x)=1$（$x>0$），$f(0)=0$。关于 $\\lim_{x\\to0}f(x)$，哪项正确？",
   "choices": [
    {
     "id": "a",
     "text": "等于0"
    },
    {
     "id": "b",
     "text": "等于1"
    },
    {
     "id": "c",
     "text": "不存在"
    },
    {
     "id": "d",
     "text": "等于−1"
    }
   ],
   "answer": "c",
   "explanation": "左极限为−1，右极限为1；二者不相等，所以双侧极限不存在。点上的函数值不改变极限。"
  },
  {
   "id": "supp-limit-03",
   "topic": "limit",
   "level": "基础",
   "prompt": "设 $f(x)=\\frac{x^2-4}{x-2}$（$x\\ne2$），$f(2)=k$。要使 $f$ 在2处连续，$k$ 应为多少？",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "2"
    },
    {
     "id": "c",
     "text": "4"
    },
    {
     "id": "d",
     "text": "8"
    }
   ],
   "answer": "c",
   "explanation": "去心邻域内 $f(x)=x+2$，极限为4；连续要求 $f(2)=4$。"
  },
  {
   "id": "supp-limit-04",
   "topic": "limit",
   "level": "基础",
   "prompt": "求 $\\lim_{x\\to0}\\frac{\\sqrt{1+x}-1}{x}$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "1"
    },
    {
     "id": "c",
     "text": "2"
    },
    {
     "id": "d",
     "text": "0.5"
    }
   ],
   "answer": "d",
   "explanation": "乘以共轭式，$x\\ne0$ 时原式为 $1/(\\sqrt{1+x}+1)$，代入得 $1/2$。"
  },
  {
   "id": "supp-limit-05",
   "topic": "limit",
   "level": "基础",
   "prompt": "角度采用弧度。求 $\\lim_{x\\to0}\\frac{\\sin(3x)}{x}$。",
   "choices": [
    {
     "id": "a",
     "text": "1"
    },
    {
     "id": "b",
     "text": "3"
    },
    {
     "id": "c",
     "text": "0"
    },
    {
     "id": "d",
     "text": "9"
    }
   ],
   "answer": "b",
   "explanation": "写成 $3\\cdot\\sin(3x)/(3x)$，利用 $\\lim_{u\\to0}\\sin u/u=1$ 得3。"
  },
  {
   "id": "supp-limit-06",
   "topic": "limit",
   "level": "进阶",
   "prompt": "求 $\\lim_{x\\to0}\\frac{1-\\cos x}{x^2}$。",
   "choices": [
    {
     "id": "a",
     "text": "1"
    },
    {
     "id": "b",
     "text": "0"
    },
    {
     "id": "c",
     "text": "0.5"
    },
    {
     "id": "d",
     "text": "2"
    }
   ],
   "answer": "c",
   "explanation": "由 $1-\\cos x=2\\sin^2(x/2)$，原式为 $\\frac12[\\sin(x/2)/(x/2)]^2$，极限为 $1/2$。"
  },
  {
   "id": "supp-limit-07",
   "topic": "limit",
   "level": "基础",
   "prompt": "求 $\\lim_{x\\to+\\infty}\\frac{2x^2-x+1}{x^2+3}$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "1"
    },
    {
     "id": "c",
     "text": "2"
    },
    {
     "id": "d",
     "text": "3"
    }
   ],
   "answer": "c",
   "explanation": "分子分母除以 $x^2$，低次项趋于0，得到2。"
  },
  {
   "id": "supp-limit-08",
   "topic": "limit",
   "level": "进阶",
   "prompt": "关于 $\\lim_{x\\to0}\\frac{1}{x^2}$，哪项正确？",
   "choices": [
    {
     "id": "a",
     "text": "等于0"
    },
    {
     "id": "b",
     "text": "趋于正无穷"
    },
    {
     "id": "c",
     "text": "趋于负无穷"
    },
    {
     "id": "d",
     "text": "左右分别趋于负无穷和正无穷"
    }
   ],
   "answer": "b",
   "explanation": "任给 $M>0$，取 $\\delta=1/\\sqrt M$，则 $0<|x|<\\delta$ 时 $1/x^2>M$。两侧均趋于正无穷；这里不是有限实数极限。"
  },
  {
   "id": "supp-limit-09",
   "topic": "limit",
   "level": "进阶",
   "prompt": "求 $\\lim_{x\\to0}x\\sin(1/x)$。",
   "choices": [
    {
     "id": "a",
     "text": "1"
    },
    {
     "id": "b",
     "text": "-1"
    },
    {
     "id": "c",
     "text": "0"
    },
    {
     "id": "d",
     "text": "2"
    }
   ],
   "answer": "c",
   "explanation": "由 $|x\\sin(1/x)|\\le |x|$ 且 $|x|\\to0$，夹逼得极限0；$\\sin(1/x)$ 本身没有极限。"
  },
  {
   "id": "supp-limit-10",
   "topic": "limit",
   "level": "进阶",
   "prompt": "求 $\\lim_{x\\to0}\\frac{e^x-1}{x}$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "1"
    },
    {
     "id": "c",
     "text": "2"
    },
    {
     "id": "d",
     "text": "3"
    }
   ],
   "answer": "b",
   "explanation": "这是 $e^x$ 在0处的导数定义，等于 $e^0=1$。"
  },
  {
   "id": "supp-derivative-01",
   "topic": "derivative",
   "level": "基础",
   "prompt": "设 $f(x)=x^2+3x$。求 $\\lim_{h\\to0}\\frac{f(1+h)-f(1)}{h}$。",
   "choices": [
    {
     "id": "a",
     "text": "4"
    },
    {
     "id": "b",
     "text": "2"
    },
    {
     "id": "c",
     "text": "5"
    },
    {
     "id": "d",
     "text": "3"
    }
   ],
   "answer": "c",
   "explanation": "差商化为 $5+h$，极限为5，即 $f'(1)$。"
  },
  {
   "id": "supp-derivative-02",
   "topic": "derivative",
   "level": "基础",
   "prompt": "设 $f(x)=(2x+1)^3$，求 $f'(0)$。",
   "choices": [
    {
     "id": "a",
     "text": "3"
    },
    {
     "id": "b",
     "text": "6"
    },
    {
     "id": "c",
     "text": "1"
    },
    {
     "id": "d",
     "text": "0"
    }
   ],
   "answer": "b",
   "explanation": "链式法则给出 $f'(x)=6(2x+1)^2$，代入0得6。"
  },
  {
   "id": "supp-derivative-03",
   "topic": "derivative",
   "level": "基础",
   "prompt": "设 $f(x)=xe^x$，求 $f'(0)$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "2"
    },
    {
     "id": "c",
     "text": "3"
    },
    {
     "id": "d",
     "text": "1"
    }
   ],
   "answer": "d",
   "explanation": "乘积法则：$f'(x)=e^x+xe^x$，故 $f'(0)=1$。"
  },
  {
   "id": "supp-derivative-04",
   "topic": "derivative",
   "level": "基础",
   "prompt": "设 $f(x)=\\frac{x+1}{x+2}$（$x\\ne-2$），求 $f'(0)$。",
   "choices": [
    {
     "id": "a",
     "text": "0.5"
    },
    {
     "id": "b",
     "text": "0.25"
    },
    {
     "id": "c",
     "text": "-0.25"
    },
    {
     "id": "d",
     "text": "1"
    }
   ],
   "answer": "b",
   "explanation": "商法则：$f'(x)=[(x+2)-(x+1)]/(x+2)^2=1/(x+2)^2$，代入得 $1/4$。"
  },
  {
   "id": "supp-derivative-05",
   "topic": "derivative",
   "level": "进阶",
   "prompt": "圆 $x^2+y^2=25$ 在点 $(3,4)$ 附近确定正值可导函数 $y=y(x)$。求该点的 $y'$。",
   "choices": [
    {
     "id": "a",
     "text": "0.75"
    },
    {
     "id": "b",
     "text": "-0.75"
    },
    {
     "id": "c",
     "text": "-1.3333333333333333",
     "displayText": "$\\frac{-4}{3}$"
    },
    {
     "id": "d",
     "text": "0"
    }
   ],
   "answer": "b",
   "explanation": "对 $x$ 求导得 $2x+2yy'=0$；因该点 $y=4\\ne0$，故 $y'=-x/y=-3/4$。"
  },
  {
   "id": "supp-derivative-06",
   "topic": "derivative",
   "level": "进阶",
   "prompt": "设 $f(x)=x^3$。下列关于 $x=0$ 的说法哪项正确？",
   "choices": [
    {
     "id": "a",
     "text": "是严格极小值点"
    },
    {
     "id": "b",
     "text": "是严格极大值点"
    },
    {
     "id": "c",
     "text": "导数不存在"
    },
    {
     "id": "d",
     "text": "导数为0，但不是极值点"
    }
   ],
   "answer": "d",
   "explanation": "$f'(0)=0$，但任意小的 $h>0$ 都满足 $f(-h)<f(0)<f(h)$，故0不是极值点。驻点条件并不充分。"
  },
  {
   "id": "supp-derivative-07",
   "topic": "derivative",
   "level": "基础",
   "prompt": "设 $f(x)=|x|$。在 $x=0$ 处，下列哪项正确？",
   "choices": [
    {
     "id": "a",
     "text": "连续且可导"
    },
    {
     "id": "b",
     "text": "连续但不可导"
    },
    {
     "id": "c",
     "text": "不连续但可导"
    },
    {
     "id": "d",
     "text": "不连续且不可导"
    }
   ],
   "answer": "b",
   "explanation": "$|x|\\to0=f(0)$，故连续；左右差商分别为−1和1，有限双侧导数不存在。"
  },
  {
   "id": "supp-derivative-08",
   "topic": "derivative",
   "level": "进阶",
   "prompt": "设 $f(x)=\\ln(1+x^2)$，求 $f'(1)$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "1"
    },
    {
     "id": "c",
     "text": "2"
    },
    {
     "id": "d",
     "text": "0.5"
    }
   ],
   "answer": "b",
   "explanation": "$1+x^2>0$，链式法则给出 $f'(x)=2x/(1+x^2)$，所以 $f'(1)=1$。"
  },
  {
   "id": "supp-derivative-09",
   "topic": "derivative",
   "level": "进阶",
   "prompt": "设 $f(x)=x^4-2x^2$，求 $f''(1)$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "4"
    },
    {
     "id": "c",
     "text": "8"
    },
    {
     "id": "d",
     "text": "12"
    }
   ],
   "answer": "c",
   "explanation": "连续求导两次：$f'(x)=4x^3-4x$，$f''(x)=12x^2-4$，代入1得8。"
  },
  {
   "id": "supp-derivative-10",
   "topic": "derivative",
   "level": "基础",
   "prompt": "曲线 $y=x^2$ 在点 $(1,1)$ 处的切线与 $y$ 轴交点的纵坐标是多少？",
   "choices": [
    {
     "id": "a",
     "text": "1"
    },
    {
     "id": "b",
     "text": "0"
    },
    {
     "id": "c",
     "text": "-1"
    },
    {
     "id": "d",
     "text": "2"
    }
   ],
   "answer": "c",
   "explanation": "切线斜率为 $2\\cdot1=2$，点斜式 $y-1=2(x-1)$，令 $x=0$ 得 $y=-1$。"
  },
  {
   "id": "supp-integral-01",
   "topic": "integral",
   "level": "基础",
   "prompt": "求 $\\int_0^1 2x(x^2+1)\\,dx$。",
   "choices": [
    {
     "id": "a",
     "text": "1"
    },
    {
     "id": "b",
     "text": "2"
    },
    {
     "id": "c",
     "text": "1.5"
    },
    {
     "id": "d",
     "text": "3"
    }
   ],
   "answer": "c",
   "explanation": "令 $u=x^2+1$，$du=2x\\,dx$，新上下限为1和2，故积分为 $[u^2/2]_1^2=3/2$。"
  },
  {
   "id": "supp-integral-02",
   "topic": "integral",
   "level": "进阶",
   "prompt": "求 $\\int_0^1 x e^x\\,dx$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "1"
    },
    {
     "id": "c",
     "text": "2"
    },
    {
     "id": "d",
     "text": "3"
    }
   ],
   "answer": "b",
   "explanation": "分部积分取 $u=x$、$dv=e^x dx$，原函数为 $(x-1)e^x$，上下限相减为 $0-(-1)=1$。"
  },
  {
   "id": "supp-integral-03",
   "topic": "integral",
   "level": "基础",
   "prompt": "求 $\\int_{-1}^{1}x\\,dx$（有向积分）。",
   "choices": [
    {
     "id": "a",
     "text": "1"
    },
    {
     "id": "b",
     "text": "2"
    },
    {
     "id": "c",
     "text": "0"
    },
    {
     "id": "d",
     "text": "-1"
    }
   ],
   "answer": "c",
   "explanation": "原函数为 $x^2/2$，两端值相同，故积分为0。负半轴的有向贡献与正半轴抵消。"
  },
  {
   "id": "supp-integral-04",
   "topic": "integral",
   "level": "基础",
   "prompt": "求 $\\int_{-1}^{1}(x^2+1)\\,dx$。",
   "choices": [
    {
     "id": "a",
     "text": "1.3333333333333333",
     "displayText": "$\\frac{4}{3}$"
    },
    {
     "id": "b",
     "text": "2"
    },
    {
     "id": "c",
     "text": "2.6666666666666665",
     "displayText": "$\\frac{8}{3}$"
    },
    {
     "id": "d",
     "text": "4"
    }
   ],
   "answer": "c",
   "explanation": "被积函数为偶函数，积分为 $2\\int_0^1(x^2+1)dx=2(1/3+1)=8/3$。"
  },
  {
   "id": "supp-integral-05",
   "topic": "integral",
   "level": "进阶",
   "prompt": "设 $G(x)=\\int_0^{x^2}(t+1)\\,dt$，求 $G'(1)$。",
   "choices": [
    {
     "id": "a",
     "text": "2"
    },
    {
     "id": "b",
     "text": "4"
    },
    {
     "id": "c",
     "text": "1"
    },
    {
     "id": "d",
     "text": "3"
    }
   ],
   "answer": "b",
   "explanation": "被积函数连续，基本定理与链式法则给出 $G'(x)=(x^2+1)2x$，代入1得4。"
  },
  {
   "id": "supp-integral-06",
   "topic": "integral",
   "level": "进阶",
   "prompt": "求反常积分 $\\int_1^{+\\infty}\\frac{1}{x^2}\\,dx$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "1"
    },
    {
     "id": "c",
     "text": "2"
    },
    {
     "id": "d",
     "text": "3"
    }
   ],
   "answer": "b",
   "explanation": "先积分到 $R>1$：$[-1/x]_1^R=1-1/R$，再令 $R\\to+\\infty$ 得1，故收敛。"
  },
  {
   "id": "supp-integral-07",
   "topic": "integral",
   "level": "进阶",
   "prompt": "反常积分 $\\int_1^{+\\infty}\\frac{1}{x}\\,dx$ 的结论是哪项？",
   "choices": [
    {
     "id": "a",
     "text": "收敛于0"
    },
    {
     "id": "b",
     "text": "收敛于1"
    },
    {
     "id": "c",
     "text": "发散至正无穷"
    },
    {
     "id": "d",
     "text": "发散至负无穷"
    }
   ],
   "answer": "c",
   "explanation": "截断积分为 $\\ln R$，随 $R\\to+\\infty$ 趋于正无穷；被积函数趋于0并不足以保证收敛。"
  },
  {
   "id": "supp-integral-08",
   "topic": "integral",
   "level": "基础",
   "prompt": "设 $F'(x)=2x$ 对一切实数成立，且 $F(0)=3$，求 $F(2)$。",
   "choices": [
    {
     "id": "a",
     "text": "4"
    },
    {
     "id": "b",
     "text": "7"
    },
    {
     "id": "c",
     "text": "3"
    },
    {
     "id": "d",
     "text": "5"
    }
   ],
   "answer": "b",
   "explanation": "$F(x)=x^2+C$，初值给出 $C=3$，所以 $F(2)=7$。"
  },
  {
   "id": "supp-integral-09",
   "topic": "integral",
   "level": "基础",
   "prompt": "求 $\\int_2^0 3x^2\\,dx$。",
   "choices": [
    {
     "id": "a",
     "text": "8"
    },
    {
     "id": "b",
     "text": "0"
    },
    {
     "id": "c",
     "text": "-8"
    },
    {
     "id": "d",
     "text": "4"
    }
   ],
   "answer": "c",
   "explanation": "原函数是 $x^3$，按给定上下限计算 $0^3-2^3=-8$；交换上下限会变号。"
  },
  {
   "id": "supp-integral-10",
   "topic": "integral",
   "level": "进阶",
   "prompt": "求曲线 $y=x$、$x$ 轴与直线 $x=-1$、$x=1$ 围成的总面积，即 $\\int_{-1}^{1}|x|\\,dx$。",
   "choices": [
    {
     "id": "a",
     "text": "0"
    },
    {
     "id": "b",
     "text": "1"
    },
    {
     "id": "c",
     "text": "2"
    },
    {
     "id": "d",
     "text": "0.5"
    }
   ],
   "answer": "b",
   "explanation": "按0分段：$\\int_{-1}^0(-x)dx+\\int_0^1x dx=1/2+1/2=1$。面积不能让正负贡献抵消。"
  }
 ],
 "mistakeCategories": {
  "supp-limit-01": "one-sided-limit",
  "supp-limit-02": "two-sided-existence",
  "supp-limit-03": "continuity-extension",
  "supp-limit-04": "rationalization",
  "supp-limit-05": "standard-trig-limit",
  "supp-limit-06": "infinitesimal-order",
  "supp-limit-07": "limit-at-infinity",
  "supp-limit-08": "infinite-limit",
  "supp-limit-09": "squeeze-theorem",
  "supp-limit-10": "exponential-limit",
  "supp-derivative-01": "derivative-definition",
  "supp-derivative-02": "chain-rule",
  "supp-derivative-03": "product-rule",
  "supp-derivative-04": "quotient-rule",
  "supp-derivative-05": "implicit-differentiation",
  "supp-derivative-06": "stationary-not-extremum",
  "supp-derivative-07": "continuity-vs-differentiability",
  "supp-derivative-08": "logarithmic-chain-rule",
  "supp-derivative-09": "second-derivative",
  "supp-derivative-10": "tangent-intercept",
  "supp-integral-01": "substitution-integral",
  "supp-integral-02": "integration-by-parts",
  "supp-integral-03": "signed-definite-integral",
  "supp-integral-04": "even-symmetry",
  "supp-integral-05": "variable-upper-bound",
  "supp-integral-06": "improper-convergent",
  "supp-integral-07": "improper-divergent",
  "supp-integral-08": "antiderivative-constant",
  "supp-integral-09": "reversed-bounds",
  "supp-integral-10": "absolute-area",
  "limit-1": "removable-point-and-domain",
  "limit-2": "continuous-substitution",
  "derivative-1": "power-rule-and-evaluation",
  "derivative-2": "power-rule-and-evaluation",
  "integral-1": "antiderivative-and-bounds",
  "integral-2": "constant-integral-and-bounds"
 },
 "mistakeLabels": {
  "one-sided-limit": "单侧极限与绝对值",
  "two-sided-existence": "左右极限与存在性",
  "continuity-extension": "连续延拓与函数值",
  "rationalization": "共轭有理化",
  "standard-trig-limit": "三角函数基本极限",
  "infinitesimal-order": "无穷小阶与恒等变换",
  "limit-at-infinity": "无穷远处的极限",
  "infinite-limit": "无穷大与有限极限的区别",
  "squeeze-theorem": "夹逼定理",
  "exponential-limit": "指数函数基本极限",
  "derivative-definition": "导数定义与差商",
  "chain-rule": "复合函数链式法则",
  "product-rule": "乘积求导",
  "quotient-rule": "商的求导",
  "implicit-differentiation": "隐函数求导",
  "stationary-not-extremum": "驻点与极值的区别",
  "continuity-vs-differentiability": "连续与可导",
  "logarithmic-chain-rule": "对数求导与定义域",
  "second-derivative": "二阶导数",
  "tangent-intercept": "切线方程",
  "substitution-integral": "换元与上下限",
  "integration-by-parts": "分部积分",
  "signed-definite-integral": "定积分的正负贡献",
  "even-symmetry": "偶函数积分对称性",
  "variable-upper-bound": "变上限积分与链式法则",
  "improper-convergent": "反常积分的收敛",
  "improper-divergent": "反常积分的发散",
  "antiderivative-constant": "原函数常数与初值",
  "reversed-bounds": "积分上下限的方向",
  "absolute-area": "面积与绝对值积分",
  "removable-point-and-domain": "约分条件与极限点",
  "continuous-substitution": "连续函数代入",
  "power-rule-and-evaluation": "幂函数求导与代入",
  "antiderivative-and-bounds": "原函数与上下限",
  "constant-integral-and-bounds": "常数积分与上下限"
 }
};
