// THE LITTLE PICTURES, by hand, on the cell grid. Letters are colours of KEY (pix.js); '.' is nothing; every icon gets its ink line when
// the sheet is built. One idea each, two cells or more thick, readable at thumb distance.
export const ICONS = {
  // ── who ──
  me: ['.lllll.', 'llwwwgl', 'lkkkkkg', 'lggkggd', 'dggkggd', '.dgkgd.', '..dgd..'],
  meOut: ['.nnnnn.', 'nnddnnn', 'nkkkkkn', 'nnnknnn', 'nnnknnn', '.nnknn.', '..nnn..'],
  trooper: ['.wwwww.', 'wwwwwwl', 'wkkwkkl', 'wwwwwwl', 'lwkkkwl', 'llkkkll', '.lllll.'],
  vader: ['...ggg...', '..gddng..', '.gdnnndg.', '.gnnnnng.', '.nrrnrrn.', '.nnnnnnn.', 'gnndgdnng', 'nnngggnnn', 'nnnndnnnn', '.nn...nn.'],
  // ── what ──
  terminal: ['ggggggg', 'gyyyynd', 'gnnnnnd', 'gyynnnd', 'gnnnnnd', 'ggggggg', '..ddd..', '.ddddd.'],
  bolt: ['...yy', '..yy.', '.yyy.', '..yy.', '.yy..', 'yy...'],
  lock: ['.lll.', 'l...l', 'ggggg', 'ggkgg', 'ggggg'],
  // ── the thumbs: 15 cells or so, drawn pale; the button tints them ──
  dash: ['ww....ww....', '.ww....ww...', '..ww....ww..', '...ww....ww.', '....ww....ww', '....ww....ww', '...ww....ww.', '..ww....ww..', '.ww....ww...', 'ww....ww....'],
  blade: ['..........ww', '.........www', '........www.', '.......www..', '......www...', '.....www....', 'l...www.....', 'll.www......', '.llww.......', '..ll........', '.gglll......', 'gg..ll......'],
  super: ['......ww......', '......ww......', '..w...ww...w..', '..ww..ww..ww..', '...w..ww..w...', 'w..ww....ww..w', 'ww..w....w..ww', '.ww........ww.', '..w..wwww..w..', '....wwwwww....', '....wwwwww....', '....llllll....', '.....gggg.....'],
  move: ['....ww....', '...wwww...', '..........', '.w......w.', 'ww..ll..ww', 'ww..ll..ww', '.w......w.', '..........', '...wwww...', '....ww....'],
  aim: ['....ww....', '....ww....', '..........', '..........', 'ww..ss..ww', 'ww..ss..ww', '..........', '..........', '....ww....', '....ww....'],
  pause: ['www..www', 'www..www', 'www..www', 'www..www', 'www..www', 'www..www', 'lll..lll', 'lll..lll'],
  knife: ['......ww', '.....www', '....www.', '...www..', 'g.www...', '.gww....', '.lgg....', 'll..g...'],
  slice: ['yyyyyyyyy', 'ynnnnnnny', 'ynyyynnny', 'ynnnnnnny', 'ynyyyyyny', 'ynnnnnnny', 'yyyyyyyyy', '...YYY...', '.YYYYYYY.'],
  arrow: ['...ww...', '..wwww..', '.wwwwww.', 'wwwwwwww', '..wwww..', '..wwww..', '..llll..', '..llll..'],
  back: ['...ww....', '..www....', '.wwwwwwww', 'wwwwwwwww', '.wwwwwwww', '..www....', '...ww....'],
  gear: ['....ll....', '.ll.ll.ll.', '.llllllll.', '..llggll..', 'llllkkgll.', '.llgkklllg', '..llggll..', '.lllllllg.', '.lg.ll.lg.', '....gg....'],
  rifle: ['..............l.', '..lllllllllllll.', 'dgggggggggdddd..', 'dggdggdgg.......', 'dg..dg..........', 'd...dd..........'],
  cluster: ['...ooo....', '..ooooo.R.', '.oorrooRRR', '.orrrrooR.', '.ooRRoo...', '..oooo....', '...dd.....'],
  // ── what a door gives you (15) ── 14 cells square
  heavyRounds: ['......ww......', '.....wwww.....', '....wwllww....', '....wllllg....', '...wwllllgg...', '...wlllllgg...', '...yyyyyyYY...', '...yyyyyyYY...', '...yYYYYYYY...', '...yyyyyyYY...', '...yyyyyyYY...', '...yyyyyyYY...', '...YYYYYYYY...', '..yyyyyyyyYY..'],
  rapidLoader: ['..............', '.ss..lllllll..', '.sss.lgggggd..', 'ssss.lwyywdd..', '.ss..lgggggd..', '.ss..lwyywdd..', '.....lgggggd..', '.ss..lwyywdd..', '.sss.lgggggd..', 'ssss.lwyywdd..', '.ss..lgggggd..', '.ss..lwyywdd..', '.....lgggggd..', '....dddddddd..'],
  lightFrame: ['.......llll...', '.......lggd...', 's......lggd...', '.sss...lggd...', '.......lggd...', 'ss.....lggd...', '..ssss.lggdd..', '.......lgggdd.', 's......lggggdd', '.sss...llllllg', '......dddddddd', '......kkkkkkkk', '..............', '..............'],
  extraThruster: ['...llllllll...', '...lggggggd...', '....lggggd....', '....dddddd....', '...lggggggd...', '..lggggggggd..', '..dddddddddd..', '...oyywwyyo...', '...ooywwyoo...', '....oyyyyo....', '....oyyyyo....', '.....oyyo.....', '......oo......', '......oo......'],
  quickCharge: ['.....llll.....', '..llllllllll..', '..lnnnnnnnng..', '..lnnnnsnnng..', '..lnnnssnnng..', '..lnnsssnnng..', '..lnnssssnng..', '..lnnnsssnng..', '..lnnnssnnng..', '..lnnnsnnnng..', '..lnnnnnnnng..', '..lssssssssg..', '..lbbbbbbbbg..', '..gggggggggg..'],
  overcharge: ['s.....ss.....s', '.s....ss....s.', '.ss..sws...ss.', '..s..sws...s..', '..ss.sww..ss..', '...s..ws..s...', '...ss.ws.ss...', '....swwwws....', '....wwwwww....', '...glwwwwlg...', '...gglllllg...', '...gggllggg...', '....dggggd....', '....dddddd....'],
  armorPlating: ['.lll......lll.', 'lwwll....llwll', 'lwllllllllllgd', 'lwllllwwllllgd', '.lllllwwllllg.', '.lgllllllllgd.', '..glllllllgd..', '..ggggggggdd..', '..lgllllllgd..', '..lggllllggd..', '...lggggggd...', '...dgggggdd...', '....dddddd....', '..............'],
  fieldMedic: ['....gggggg....', '....dddddd....', '.....llll.....', '....lssssl....', '...lsswwssl...', '...lsbwwbsl...', '...lwwwwwwl...', '...lwwwwwwl...', '...lsbwwbsl...', '...lsbwwbsl...', '...lsbbbbsl...', '...lsbbbbsl...', '....llllll....', '....dddddd....'],
  glassCannon: ['..........www.', '........wwssw.', '......wwskksw.', '.....wsskksww.', '....wskssssw..', '...wsskssww...', '..wsssskw.....', '..wsskkw......', '..wssksw......', '...wsw..gg....', '.ddgggddggd...', 'dggddgggdd....', 'dgd..dgd......', '.dd...dd......'],
  siegeStance: ['......ll......', '......lg......', '......lg......', '...lllllggg...', '...lggggggd...', '...lggggggd...', '....lggggd....', '...lg.gg.gd...', '..lg..gg..gd..', '.lg...gg...gd.', '.lg...gg...gd.', 'lgg..dggd..ggd', 'ddd..dddd..ddd', '..............'],
  lightweightRig: ['..........www.', '........wwwww.', '.......wwwwwl.', '......wwwwwwl.', '.....wwwwwwl..', '....wwwwlwwl..', '....wwwlwwl...', '...wwwlwwl....', '...wwlwwl.....', '...wlwll......', '..ll..........', '.ll...........', 'll............', '..............'],
  hairTrigger: ['..............', 'llllllllllllll', 'lggggggggggggd', 'dddddddddddddd', '..dg.......gd.', '..dg...ss..gd.', '..dg..ss...gd.', '..dg..ss...gd.', '..dg..sss..gd.', '..dgg..ss.ggd.', '...dgg...ggd..', '....dggggdd...', '.....dddd.....', '..............'],
  momentum: ['..............', 'dd............', 'ddd...gg......', '.ddd..ggg...ww', '..ddd..ggg..ww', '...ddd..ggg.ww', '...ddd..ggg.ww', '..ddd..ggg..ww', '.ddd..ggg..www', 'ddd..ggg..www.', 'dd...gg...ww..', '..............', '..............', '..............'],
  lastResort: ['...wwwwwwww...', '..wwwwwwwwwl..', '.wwwwwwwwwwll.', '.wwwwwwwwwwll.', '.wkkkwwkkkwll.', '.wkkkwwkkkwll.', '.wkkrwwkkrwll.', '.wwwwkkwwwwll.', '..wwwkkwwwll..', '...wwwwwwll...', '...wkwkwkl....', '...wkwkwkl....', '...wwwwwwl....', '....llllll....'],
  killHeal: ['......rr......', '......rr......', '.....rrrr.....', '.....rrrr.....', '....rrrrrr....', '...rrwrrrrr...', '...rwrrrrrr...', '..rrwrrrrrRR..', '..rrwrrrrrRR..', '..rrrrrrrrRR..', '..rrrrrrrRRR..', '...rrrrrRRR...', '....RRRRRR....', '..............'],
};
