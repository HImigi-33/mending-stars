// 三个关卡 + 剧情文本。每一关都分成六章，写在 level1.js、level2.js、level3.js 里。
import { L1 } from './level1.js';
import { L2 } from './level2.js';
import { L3 } from './level3.js';

export const INTRO = [
  '每天夜里，小满床头的星星灯都会亮起来，\n把噩梦挡在门外。',
  '可是今晚，灯碎了。\n三片星光掉进了被子底下的世界：枕中国。',
  '床角那只缝过七次的布偶熊，\n慢慢抬起了眯着的眼睛。',
  '它叫 himigi。它答应过小满：\n只要有它在，就不用怕黑。',
];
export const ENDING = [
  '三片星光终于拼到了一起。\n最后一片，原来一直藏在 himigi 背后的拉链里。',
  '原来第七次缝补的那天，\n小满把自己最亮的一颗愿望放了进去，轻轻拉上了拉链。',
  '灯重新亮了。\n可小满翻了个身，伸手把它关掉了。',
  '「没关系呀。」小满抱紧 himigi，\n「天黑了，才看得见星星。」',
];

export const LEVELS = [L1, L2, L3];
