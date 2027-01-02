// The paper theatre. Every silhouette is cut here in a 200 × 200 square.
// Layer shadows and dyed paper are defined once, even for the 30-card board.
(() => {
  'use strict';
  const stock = {
    rice: ['#fffef0','#fff0be','#ffb976'],
    honey: ['#fff795','#ffbd39','#f06924'],
    fire: ['#ffc84b','#ff6934','#ca234e'],
    berry: ['#ff8576','#e23059','#891c50'],
    petal: ['#ffcfac','#ff8292','#d84474'],
    plum: ['#ad4368','#65204e','#391535'],
    grape: ['#cb8cd9','#8b438c','#461b5c'],
    iris: ['#f7cdf4','#d48be8','#8851a1'],
    sea: ['#7af7c0','#16bca0','#106571'],
    jade: ['#28c9a6','#087978','#224059'],
    mint: ['#ffffba','#a9f3bf','#47bca6'],
    lime: ['#fcf77e','#b7d936','#4b9d4b'],
    fern: ['#d8ee61','#50ad57','#13705a'],
    toast: ['#ffcc77','#e77b39','#943453'],
    bark: ['#c55551','#7d344b','#4b2043']
  };
  const dark = '#421734', cream = '#fffadb', glint = '#fffef3';
  const dye = c => stock[c] ? 'url(#mp-' + c + ')' : c;
  const cut = n => `<filter id="mp-l${n}" x="-35%" y="-35%" width="180%" height="190%" color-interpolation-filters="sRGB">
    <feDropShadow dx="${n * .6}" dy="${n * 2.6}" stdDeviation="${n * 2}" flood-color="#551333" flood-opacity="${n === 1 ? .32 : .42}"/>
  </filter>`;
  const defs = Object.entries(stock).map(([name, [a,b,c]]) => `<linearGradient id="mp-${name}" x1=".24" y1="0" x2=".68" y2="1">
    <stop stop-color="${a}"/><stop offset=".51" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('') + cut(1) + cut(2);
  const path = (c, d) => `<path fill="${dye(c)}" d="${d}"/>`;
  const oval = (c,x,y,r,h=r) => `<ellipse fill="${dye(c)}" cx="${x}" cy="${y}" rx="${r}" ry="${h}"/>`;
  const group = (t,s) => `<g transform="${t}">${s}</g>`;
  const flip = s => group('translate(200 0) scale(-1 1)', s);
  const both = s => s + flip(s);
  const turn = (a,x,y,s) => group(`rotate(${a} ${x} ${y})`,s);
  const lift = (s,n=1) => `<g filter="url(#mp-l${n})">${s}</g>`;
  const hinge = (x,y,angle,s) => `<g class="hinge" style="transform-origin:${x}px ${y}px;--bend:${angle}deg">${s}</g>`;
  const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('');
  const spark = (x,y,r,c=cream) => group(`translate(${x} ${y}) scale(${r/10})`,path(c,'M0-11Q1-1 8 0Q1 2 0 11Q-1 1-8 0Q-1-2 0-11'));
  const gem = (x,y,r,c='honey') => group(`translate(${x} ${y}) scale(${r/10})`,path(c,'M0-12L8 0 0 12-8 0Z')+path('#fff7b4','M0-12V0H-8Z'));
  // Irises are separate pieces behind an offset dark pupil, with two pinholes of light.
  function eye(x,y,r,c='honey',look=0) {
    return group(`translate(${x} ${y}) scale(${r/10})`,
      oval(cream,0,0,10,11) + oval(c,look,0,8.2,10) + oval(dark,look,0,5.8,8.2)
      + oval(glint,look-2.4,-4.2,2.6) + oval('#ffe7ad',look+2.8,3.7,1.15));
  }
  function moonwing() {
    // A silk moth with little crescent windows in four unequal wings.
    const train = path('jade','M94 100C52 83 23 111 30 146L38 142C29 164 51 182 67 158L69 169Q87 154 100 112Z')
      + path('sea','M87 108Q40 116 39 142L51 136Q42 179 72 143Z')
      + path('mint','M85 118L49 128 64 117ZM79 129L60 152 65 136Z')
      + oval('plum',58,139,10,11) + oval('honey',59,138,7,8) + oval('berry',61,136,4);
    const fan = path('plum','M96 97C78 51 47 36 7 29Q5 50 12 71L17 68L14 78Q17 97 39 101L34 104Q56 120 94 111Z')
      + path('jade','M93 103Q75 58 12 36Q21 62 23 77L36 75L27 82Q39 109 92 108Z')
      + path('sea','M90 99Q72 60 20 44Q30 53 35 70L53 69 44 79Q54 99 90 102Z')
      + path('mint','M83 88Q60 60 24 44L51 65 64 69ZM86 104Q58 101 40 91L69 97Z')
      + path('honey','M10 32Q8 53 17 61L21 58 24 64 27 56Z')
      + oval('honey',51,78,17) + oval('fire',51,81,14)
      + oval('plum',52,78,11) + path(cream,'M55 69A9 9 0 1 0 60 83Q47 86 55 69')
      + spark(60,74,4) + oval(cream,33,64,3) + oval('#ffbe56',35,93,2) + oval(cream,45,99,1.8);
    const feeler = path('plum','M96 71C96 39 72 41 66 14Q90 23 95 40L91 38Q100 51 98 71Z')
      + path('honey','M68 16L80 37 73 34 83 46 91 44Z') + oval('honey',68,16,4);
    return both(hinge(99,105,-12,lift(train))) + both(hinge(95,103,17,lift(fan,2)))
      + lift(path('plum','M82 104L118 104Q123 149 100 178Q77 149 82 104Z')
        + path('honey','M84 126L100 135 116 126 114 137 100 145 86 137ZM89 148L100 154 111 148 101 169Z'))
      + both(hinge(97,63,-18,feeler))
      + lift(path('rice','M72 101L82 87H118L132 101 124 102 131 116 119 113 122 125 100 119 78 125 81 113 69 116 76 102Z')
        + path('honey','M75 105L97 101 125 104 114 114 105 114 100 122 94 114 85 114Z'))
      + lift(path('plum','M76 88Q71 64 89 60L86 54 99 58 110 53 109 59Q127 64 124 88Q120 105 100 105T76 88Z')
        + both(eye(88,84,9.5,'sea',1)) + gem(100,69,6) + path('petal','M95 95Q100 97 105 94Q101 103 95 95Z'));
  }

  function cinder() {
    // A little fire dragon. The long paper tail coils back underneath the jaw.
    const wing = path('berry','M81 125Q52 44 8 58Q26 71 15 97Q39 90 42 119Q61 111 70 140Z')
      + path('fire','M69 116L23 66Q35 78 24 89Q46 86 49 110Z')
      + path('honey','M15 59Q35 62 73 106Q49 63 15 59ZM32 78L53 97 42 81Z');
    const horn = path('honey','M108 54Q75 51 60 11L53 41 59 39 60 57 83 72Z')
      + path('rice','M60 12L68 42 56 36Z') + path('fire','M59 49L85 51 63 57Z');
    return hinge(74,120,17,lift(wing)) + path('fire','M44 154L30 139 39 135 25 113 42 119 46 94 58 103 66 82 78 100 93 105 92 153Z')
      + lift(path('jade','M104 85Q137 113 133 136C190 108 196 151 164 172C136 191 63 194 45 157Q20 113 85 74Z')
        + path('sea','M74 98C33 118 35 167 85 174Q140 186 165 155Q125 168 109 141Z')
        + path('mint','M94 104Q137 106 139 136L161 136Q142 161 90 161Q72 142 94 104Z')
        + path('#46bca1','M103 129L133 131 109 136ZM108 141L143 140 117 147Z')
        + path('sea','M109 163Q135 169 163 152Q173 135 143 143Q179 116 181 145Q180 174 119 181Z')
        + path('honey','M175 134L188 128 181 144ZM162 161L170 174 156 168ZM145 170L147 181 132 174Z'))
      + lift(path('jade','M93 125L119 152 97 154 94 171 71 169Q60 142 93 125Z')
        + path('rice','M70 168L83 159 81 169 93 161 93 171Z') + gem(60,130,5) + gem(55,142,3))
      + flip(hinge(76,56,8,horn))
      + lift(path('fire','M102 63L113 25 124 38 147 28 143 54 128 70Z') + horn)
      + lift(path('jade','M145 58L127 43 101 45 78 63 42 54 55 77 46 82 65 97 59 103 91 124 142 122 173 103 167 82 149 79Z')
        + path('sea','M52 61L85 68Q118 33 145 59L150 90 97 102 78 86Z')
        + path('mint','M54 61L87 71 75 76ZM63 86L86 85 82 92Z')
        + path('rice','M89 99Q102 128 162 106L151 125Q84 146 89 99Z')
        + path(dark,'M96 99Q130 120 171 95L157 112Q120 130 96 99Z')
        + path(cream,'M121 105L136 108 127 118ZM151 104L161 101 157 112Z')
        + eye(116,80,16,'honey',1.8)
        + path('jade','M87 60L139 74 134 62 99 53Z')
        + path('lime','M86 56L133 68 103 56Z')
        + path('sea','M133 83Q168 72 180 83L174 99Q145 114 116 100Z')
        + path('mint','M138 82L170 79 158 85 130 87Z') + oval('jade',162,89,4,3)
        + gem(84,93,5) + gem(94,99,3))
      + hinge(174,99,-13,path('fire','M175 105Q185 97 179 92Q192 96 194 87Q204 114 175 105Z') + path('honey','M177 104L194 97 189 106Z'));
  }

  function pip() {
    const gills = path('berry','M58 79C43 58 34 51 29 28Q55 33 59 67L71 83 51 117Q17 122 7 103Q14 101 30 101Q8 93 5 65Q30 68 54 90Z')
      + path('petal','M57 77L37 41 42 64 34 59 57 84ZM10 72Q35 75 53 95L23 91 32 89ZM48 108L14 105 29 111 26 114Z')
      + path('rice','M17 76L50 91 29 84ZM38 44L50 61 42 56Z');
    return hinge(119,159,21,lift(path('berry','M101 147Q170 176 180 126C201 184 131 192 112 178Z')
      + path('petal','M120 164Q166 171 180 137Q181 190 120 177Z')))
      + lift(path('petal','M81 112Q51 150 73 173L61 183 82 178 93 181 99 173 115 175 137 185 133 173 139 170 131 135 114 114Z')
        + oval('rice',101,146,24,28))
      + both(hinge(100,130,-20,path('berry','M85 126Q64 129 54 139L46 132 46 140 36 142 44 148 38 155Q60 160 85 148Z') + path('petal','M45 148L72 138 79 150 58 155Z')))
      + both(hinge(62,98,17,lift(gills)))
      + lift(path('petal','M44 99C41 66 61 48 97 47L93 39 116 47Q153 48 157 88Q167 132 105 137Q43 137 44 99Z')
        + path('rice','M52 101Q61 86 89 100Q100 106 111 100Q141 86 151 101Q151 128 103 130Q53 128 52 101Z')
        + eye(71,86,14,'grape',1.8) + eye(130,86,14,'grape',1.8)
        + both(oval('#f67475',63,106,8,4) + oval('#fff0b1',60,104,2))
        + path('plum','M84 105Q100 112 117 103Q108 124 93 116Z')
        + path('#f86d7c','M93 114Q100 110 108 114Q101 119 93 114Z')
        + oval(cream,85,64,4) + oval(cream,95,59,2.5) + oval(cream,89,56,1.5))
      + spark(159,41,8) + spark(25,129,6);
  }

  function bramble() {
    const rack = path('toast','M84 86C65 67 18 78 8 26L26 44 21 14 31 19 39 49 49 40 46 27 55 19 59 45 47 60 66 66 65 44 74 32 73 56 84 71Z')
      + path('honey','M66 66L42 59 54 44 52 28 58 44 47 60ZM30 48L25 21 32 23 39 51 47 43 37 58 12 35Z')
      + path('rice','M35 48L27 22 32 26ZM51 57L58 42 58 34 60 45Z') + spark(14,15,6);
    const ear = path('plum','M75 107Q28 116 17 78Q43 72 73 92Z') + path('petal','M65 102Q42 104 28 83Q46 82 65 102Z');
    return both(hinge(87,85,7,lift(rack))) + both(hinge(68,104,-16,ear))
      + lift(path('plum','M77 113L119 111 148 157 159 179Q113 193 40 179L53 159 49 159Z')
        + path('grape','M94 131L56 160 66 158 51 178 88 181 114 158 125 152Z')
        + path('rice','M80 129L124 129 131 155 121 152 104 188 70 166 77 165 65 155Z')
        + path('honey','M63 161L94 175 111 168 136 155 130 166 104 184 62 169Z'))
      + lift(path('grape','M100 60L89 53 88 63Q55 69 56 106L51 126 68 123 85 149H115L132 123 149 126 144 106Q145 69 109 63L110 55Z')
        + both(path('rice','M97 126Q92 99 63 89L61 110 56 118 75 117 87 145Z')
          + eye(78,105,9,'sea',0)
          + path('plum','M61 91L87 99 83 93 66 87Z') + oval(cream,77,81,3))
        + path('plum','M100 89L91 116 80 132Q80 161 100 158Q120 161 120 132L109 116Z')
        + oval('rice',100,137,18,15) + path(dark,'M89 130Q100 125 111 130Q100 149 89 130Z')
        + gem(100,79,12) + spark(100,79,5));
  }


  function flare() {
    // Phoenix rising. Long feathers in the tail curl against the wing stroke.
    const wing = path('berry','M86 128C49 130 13 102 20 85L40 87Q5 70 10 46L31 57Q17 36 23 9Q58 55 83 72L94 104Z')
      + path('fire','M84 121Q36 112 27 91L61 99Q25 85 15 57L48 73Q31 48 26 24L79 74Z')
      + path('honey','M74 108L39 98 70 101Q38 84 31 71L65 89 41 50 82 86Z')
      + path('rice','M63 77L34 39 47 64ZM57 89L22 62 39 81ZM70 116L38 100 52 111Z');
    return both(hinge(90,109,19,lift(wing,2)))
      + hinge(99,114,-17,lift(path('berry','M98 113C111 149 48 132 35 163Q52 152 67 159Q48 168 69 191Q66 174 92 172Q84 180 99 193Q97 177 132 161Q156 153 169 167Q164 131 118 132Z')
        + path('fire','M85 144L57 151 86 152 66 174C94 152 109 181 137 144L123 148 128 139Z')
        + path('honey','M100 135L85 157 111 148 101 166 125 146Z')))
      + lift(path('fire','M74 98Q69 72 103 55L125 64 121 90 137 97 127 119 128 130 100 154 79 136 79 129 64 108Z')
        + path('honey','M82 110Q98 69 124 92L115 100 128 104 113 124 115 129 100 144 93 126 90 130Z')
        + path('rice','M94 108L112 94 109 110 114 111 101 130Z')
        + both(path('berry','M69 95Q49 127 28 126Q46 144 83 119Z') + path('honey','M43 130L71 114 61 129Z')))
      + lift(hinge(98,73,-16,path('berry','M100 88Q57 66 57 42L76 51 68 19 89 37 96 7Q111 37 118 37L128 21 127 55Z')
        + path('fire','M96 66L69 50 89 56 77 35 93 44 99 22 112 44 122 40 109 61Z')))
      + lift(path('fire','M79 61Q118 35 137 60L137 73 116 93 83 99 90 87 71 83Z')
        + path('honey','M85 89L107 70 133 64 121 83Z') + eye(115,68,11,'sea',1.5)
        + path('berry','M92 54L130 64 119 53Z') + path('honey','M130 63Q156 60 152 85Q148 76 125 78Z')
        + path('rice','M134 64Q143 64 147 69L131 68Z') + gem(95,73,5))
      + spark(51,29,5) + spark(149,18,9);
  }

  function swirl() {
    const stalk = path('jade','M136 109L116 44 127 47 141 104Z')
      + oval('sea',121,44,17) + eye(122,43,13,'honey',1.6);
    const shell = path('plum','M83 158Q12 164 12 105C12 32 100 22 122 79Q148 134 83 158Z')
      + oval('berry',69,100,52,55)
      + path('honey','M94 149C133 132 131 62 78 55C22 49 4 118 57 136C109 154 128 79 75 73C43 68 31 114 62 119Q84 124 87 106Q90 85 66 91Q94 92 77 107Q55 115 57 95C63 71 109 90 91 116C73 147 18 110 46 76C79 39 143 102 94 149Z')
      + path('rice','M27 92Q28 57 62 55Q39 65 27 92Z') + oval(cream,36,75,3)
      + path('fire','M27 131L62 145 74 151Q38 152 27 131Z');
    return hinge(133,104,-17,stalk) + hinge(158,99,15,group('translate(62 1) rotate(17 121 44)',stalk))
      + lift(path('jade','M12 162L59 136 111 141Q119 122 108 98C97 70 175 59 181 96L173 118Q157 125 156 144Q155 176 125 178L60 177Z')
        + path('mint','M20 162L71 155Q140 167 137 125L132 116 174 107Q145 131 149 147Q144 173 116 171Z')
        + path('plum','M132 99Q158 110 174 96Q159 126 132 99Z')
        + path('petal','M145 110Q152 105 163 109Q154 115 145 110Z') + oval('#f98464',129,99,6,4)
        + oval('mint',149,89,3) + oval('mint',156,87,2))
      + hinge(91,150,9,lift(shell,2)) + spark(24,48,10) + gem(46,34,6);
  }

  function vex() {
    const wing = path('plum','M97 120C72 84 46 53 8 52Q17 85 8 125Q26 107 43 142Q57 128 80 156Z')
      + path('grape','M79 140Q33 76 18 63L16 111Q28 101 41 128L33 90 51 129Q66 125 79 140Z')
      + path('berry','M18 69Q26 94 33 106L19 101ZM35 78L64 119 52 114Z')
      + path('petal','M13 56L59 82 31 61Z') + gem(26,86,4);
    const ear = path('plum','M91 66C74 33 59 41 41 13L42 48 50 46Q40 73 69 96Z')
      + path('petal','M78 71L48 29 53 52 60 51 58 67 68 82Z') + path('berry','M54 44L75 69 63 64Z');
    return both(hinge(92,121,24,lift(wing,2)))
      + lift(path('plum','M79 106L60 166 80 159 79 181 101 168 125 181 121 159 142 165 120 106Z')
        + path('grape','M100 171L71 135 75 122 115 119 129 135Z')
        + path('iris','M78 121L122 121 119 134 110 133 100 155 90 134 80 135Z') + gem(100,136,6))
      + both(hinge(72,79,14,ear))
      + lift(path('grape','M66 61L81 48 82 54 98 40 98 51 119 43 117 55 139 64 146 91 155 105 141 104 149 116Q96 145 51 116L59 104 45 105 54 93Z')
        + path('plum','M50 74L96 83 100 94 104 83 150 74 142 100Q101 148 58 100Z')
        + both(eye(79,90,12,'honey',-1.6)
          + path('grape','M54 67L97 91 92 74Z') + path('iris','M55 70L88 83 71 72Z'))
        + path('petal','M93 98Q100 94 107 98L100 104Z')
        + path(dark,'M75 105Q100 117 125 105Q103 139 75 105Z')
        + both(path(glint,'M80 108L92 110 86 123Z')) + path('petal','M94 118Q101 113 111 117Q102 124 94 118Z'))
      + spark(23,34,6) + spark(176,33,9);
  }

  function ripple() {
    const tail = path('berry','M74 101Q42 93 10 113C27 124 42 127 57 126Q33 157 53 185Q63 162 88 153L85 137 98 122Z')
      + path('fire','M79 108Q53 100 23 114L45 117 39 112 76 121Q52 139 53 173L66 145 63 161 85 143Z')
      + path('rice','M59 152L69 118 78 127ZM23 114L43 108 64 117Z');
    const fin = path('fire','M99 57Q41 42 35 86L55 82 51 88 99 91Z')
      + path('rice','M89 62L46 76 58 65Z');
    return hinge(89,117,-23,lift(tail)) + hinge(94,74,21,fin)
      + lift(path('berry','M80 134C143 114 60 68 100 38Q129 13 171 40Q214 70 162 119Q127 152 80 134Z')
        + path('rice','M82 134C105 118 110 111 93 80C68 25 148 14 179 52Q199 88 153 117Q118 138 82 134Z')
        + path('fire','M93 78Q86 44 113 38Q137 37 139 64L131 88Q114 99 111 126L92 133Q118 108 93 78Z')
        + path('berry','M110 39Q154 14 176 54L152 48Q131 50 110 39Z')
        + path('honey','M98 72Q115 47 129 77Q105 66 102 81Z')
        + path('fire','M143 115Q139 101 165 87L186 72Q183 105 143 115Z')
        + path('honey','M84 126L106 112 116 124 108 139Z')
        + path('rice','M66 123L93 123 88 136 70 138Z'))
      + lift(eye(156,70,17,'sea',-1.3)
        + path('plum','M171 86L182 78 178 90 163 93Z') + oval('berry',177,67,3,2)
        + oval(cream,114,61,3) + oval(cream,107,70,2))
      + hinge(135,99,-28,lift(path('fire','M146 94Q137 82 120 111Q104 140 127 174Q152 161 153 125L144 132Z')
        + path('rice','M136 107L123 148 137 132 128 166 119 146Z') + path('honey','M141 103L147 126 134 150Z')))
      + oval('#fff8cfbe',57,35,12) + oval('petal',57,35,7) + oval(glint,54,32,3)
      + oval(cream,75,19,5) + spark(36,49,7);
  }

  function bolt() {
    const legs = path('plum','M65 88L31 76 19 43 20 70 28 85 62 100ZM63 112L26 116 12 139 11 123 21 108 61 101ZM72 133L45 153 27 179 34 155 56 126Z')
      + path('sea','M24 69L32 77 52 83 39 88 28 82ZM26 109L45 108 27 114 16 123ZM55 135L49 146 36 151Z');
    const shell = path('jade','M99 90C36 74 31 152 88 184L99 168Z')
      + path('sea','M92 97Q59 91 55 124Q60 157 83 170Z')
      + path('mint','M91 102L62 125 79 117 66 141 90 120Z')
      + oval('jade',77,136,8) + gem(77,135,6);
    return both(hinge(78,105,-10,legs))
      + lift(path('plum','M68 80L134 80 146 132 123 171 100 191 71 171 54 135Z')
        + path('honey','M76 137L100 150 124 137 117 158 100 176 80 154Z'))
      + both(hinge(97,98,20,lift(shell)))
      + lift(path('jade','M54 96L54 72Q63 51 100 54Q137 51 146 72L146 96 116 116H84Z')
        + path('plum','M51 68Q100 99 149 68L142 90 114 101H86L58 90Z')
        + both(eye(76,85,10,'honey') + path('jade','M51 60L95 86 91 66Z') + path('mint','M60 67L89 78 80 69Z'))
        + path('honey','M91 99H109L100 110Z'))
      + hinge(100,84,-10,lift(path('jade','M99 86C78 67 80 42 90 34L70 24 78 6 99 24 122 6 130 25 110 35Q96 57 116 69Z')
        + path('sea','M100 81L89 56 95 31 78 21 79 12 99 30 121 15 114 26 100 33 98 59 109 68Z')
        + path('honey','M73 24L78 6 99 24 122 6 127 17 121 14 100 31 78 13Z') + gem(99,63,9)))
      + both(spark(45,41,6));
  }


  function morel() {
    const arm = path('bark','M74 138Q42 135 45 103L37 107 29 101 30 114Q34 155 80 152Z')
      + path('honey','M39 126Q11 126 10 87Q38 93 39 126Z') + path('lime','M41 117Q29 88 59 80Q62 107 41 117Z');
    return both(hinge(78,139,-20,arm))
      + lift(path('toast','M68 104H130Q116 129 136 159L124 181 113 184 102 174 88 174 76 186 56 179Q74 147 68 104Z')
        + path('rice','M77 100H124Q111 129 129 155L119 171 106 166 75 174 65 170Q83 140 77 100Z')
        + path('fern','M61 137L76 141 70 131 100 139 125 133 119 142 138 138 126 150 107 146 99 156 85 147 71 150Z') + gem(100,144,7))
      + lift(oval('plum',99,105,47,33)
        + path('bark','M62 119Q74 138 113 133L134 122 129 99 70 96Z')
        + eye(80,111,11,'lime',-1.1) + eye(117,111,11,'lime',-1.1)
        + path('petal','M88 121L107 122Q100 137 88 121Z') + both(oval('#f27165',66,120,5,2)))
      + hinge(100,87,-10,lift(path('berry','M7 82C19 72 34 65 45 47Q78 2 120 18C149 23 151 56 192 75Q191 103 100 102Q27 104 7 82Z')
        + path('fire','M15 78Q40 58 55 37Q83 8 117 21Q144 32 153 56L180 75Q96 97 15 78Z')
        + path('honey','M20 84Q101 102 184 77L166 94Q105 109 20 91Z')
        + oval('rice',96,48,24,21) + oval('rice',49,67,13,9)
        + oval('rice',148,65,13,12) + oval(cream,74,73,4) + oval(cream,129,42,5)
        + path('petal','M56 40Q86 7 124 26Q89 19 56 40Z'),2))
      + spark(24,44,7) + spark(159,27,10);
  }

  function blade() {
    const scythe = path('jade','M75 168Q22 131 23 70L43 64 34 113 45 117 38 122Z')
      + path('fern','M47 154L10 85Q4 66 23 49L26 66 69 109 54 108 58 120 45 116 47 126 27 104Z')
      + path('lime','M17 59L21 84 45 143 16 91ZM22 70L48 104 33 96Z')
      + path('mint','M12 72L22 105 11 87Z');
    return both(hinge(94,69,21,path('jade','M96 75Q84 16 44 9L39 16Q70 9 96 83Z') + oval('honey',44,14,6)))
      + both(path('jade','M94 162L55 126 39 172 23 175 42 177 57 145 86 172ZM90 144L65 96 39 123 70 114Z'))
      + lift(path('fern','M78 100H121L118 137 136 155 101 191 60 159 86 134Z')
        + path('lime','M92 105H115L106 137 121 156 101 182 81 159 93 136Z')
        + path('jade','M79 143L102 152 122 144 101 163ZM76 159L99 174 123 161 100 185Z'))
      + both(hinge(79,145,24,lift(scythe)))
      + lift(path('fern','M36 46L79 45 100 56 129 42 166 48 149 88 103 121 62 104Z')
        + path('lime','M64 48L100 57 157 45 120 101 98 113 80 101Z')
        + path('jade','M70 91L97 102 129 86 110 113 93 115Z')
        + both(turn(-26,62,69,oval('jade',62,69,20,30) + eye(62,71,16,'honey',1.5))
          + path('fern','M43 42Q83 38 90 96L55 67Z') + path('mint','M49 49L83 83 66 54Z'))
        + path('rice','M85 97L99 103 91 108ZM109 109L101 102 116 97Z') + gem(100,75,7))
      + hinge(99,117,-13,path('berry','M75 110L119 118 171 95 165 108 189 109 155 125 90 128Z')
        + path('fire','M80 114L119 119 165 101 145 116 121 123Z'));
  }

  function pinch() {
    const claw = path('berry','M68 117L32 108 21 86 35 78 47 98 77 101Z')
      + path('fire','M42 99L31 86C-4 87 4 28 51 25Q35 45 43 60L58 31Q86 84 42 99Z')
      + path('berry','M41 94L20 79Q48 84 60 54Q74 81 41 94Z')
      + path('honey','M9 60Q14 37 43 29L26 44 22 56Z')
      + oval(cream,21,65,4) + oval(cream,25,72,2);
    const legs = path('berry','M64 127L19 122 5 150 24 136 60 142ZM59 142L26 148 14 173 38 158 72 157ZM88 157L49 165 41 188 60 174 90 169Z')
      + path('fire','M44 128L20 124 32 135ZM62 151L31 151 46 157Z');
    return both(legs) + both(hinge(70,114,24,lift(claw,2)))
      + both(hinge(78,111,-15,path('berry','M74 114L66 71 87 68 90 109Z')
        + oval('fire',79,67,19,24) + eye(80,67,16,'sea',1.8)
        + path('berry','M62 43L93 60 94 52Z')))
      + lift(path('berry','M37 103L54 105 57 91Q99 76 145 91L147 104 165 103 156 119 165 123 148 153 119 169 76 167 47 147 36 125 46 121Z')
        + path('fire','M42 107L59 110 57 94Q102 79 144 94L146 111 158 108 142 140 99 153 60 137Z')
        + path('honey','M64 102Q111 78 139 100Q105 95 64 102Z')
        + path('rice','M51 131Q100 163 148 131L131 151 104 164 72 155Z')
        + both(oval('berry',65,120,9,5) + oval(cream,60,116,2))
        + path('plum','M76 114Q102 125 130 107Q117 145 88 134Z')
        + path(cream,'M81 118Q107 124 124 113L119 120 87 125Z') + path('#ff7f72','M89 131Q99 123 111 132Q98 139 89 131Z'))
      + spark(95,25,11) + gem(110,38,4);
  }

  function twist() {
    const tail = path('jade','M111 140C-5 212 1 78 55 83C105 89 83 159 49 141Q31 129 52 114Q43 130 63 125Q75 104 53 102C26 103 21 155 62 154Q89 153 96 109Z')
      + path('lime','M24 149C-4 117 26 76 55 85Q91 95 73 128Q76 98 56 96Q19 93 24 149Z') + gem(25,108,4);
    return path('bark','M6 169L126 158 151 142 169 141 156 154 198 150 189 163 18 181Z')
      + path('fern','M29 171Q3 175 8 142Q28 144 29 171ZM151 152Q156 122 190 125Q184 147 151 152Z')
      + hinge(100,129,13,lift(tail))
      + lift(path('jade','M78 126L80 89 120 80 150 107 148 134 133 154H75Z')
        + path('lime','M34 81L49 60 58 66 70 43 80 51 99 29 117 53 134 45 149 83 117 109Z')
        + path('fern','M49 74Q98 29 128 61L105 120 87 143 66 104Z')
        + path('sea','M52 72L67 101 71 64ZM83 53L84 112 101 57Z')
        + path('mint','M83 153Q111 149 126 98L145 122 138 144 108 159Z'))
      + lift(path('fern','M104 85L116 32Q161 37 160 76Q183 80 183 94Q186 116 149 118Q111 122 104 85Z')
        + path('lime','M117 42Q149 42 160 80L175 81 182 97 147 99 119 84Z')
        + path('plum','M122 92Q147 106 181 94Q157 119 122 92Z')
        + path('mint','M130 102Q156 112 181 97Q171 125 130 102Z')
        + oval('jade',165,87,2.8) + oval('jade',104,71,38))
      + hinge(105,72,-31,lift(oval('lime',104,70,34) + oval('sea',104,70,27) + oval('honey',104,70,22)
        + eye(109,70,16,'iris',1) + path('mint','M78 65Q85 40 108 41L94 48Z')))
      + lift(path('fern','M90 131Q55 125 66 161L58 170 79 165 83 177 90 155 79 147ZM143 122Q116 122 131 154L113 166 135 163 141 172 148 152 136 141Z')
        + path('lime','M69 142L83 136 72 159ZM129 134L138 127 133 143Z'));
  }

  function wisp() {
    const ribbon = path('grape','M52 94C66 139 18 131 33 163Q25 139 67 142Q81 140 79 111Z')
      + path('petal','M70 110C95 149 13 144 67 185C52 151 113 169 88 110Z')
      + path('rice','M77 130Q77 146 56 156L75 150Z')
      + path('berry','M90 107Q91 155 78 164Q104 157 96 108Z');
    return both(hinge(78,107,-16,lift(ribbon)))
      + lift(path('grape','M19 105L31 79C31 6 149-13 168 71L182 108Q130 131 100 112Q68 137 19 105Z')
        + path('iris','M30 100Q31 14 100 16Q168 12 171 100Q99 124 30 100Z')
        + path('berry','M43 95Q55 37 100 41Q143 40 157 97Q115 124 43 95Z')
        + path('petal','M49 93Q68 41 100 44Q139 48 151 90L119 99 81 96Z')
        + path('rice','M40 71Q50 26 97 24Q60 40 58 65ZM55 87Q76 32 105 33Q83 43 80 60Z')
        + oval(cream,131,41,7,5) + oval(glint,142,50,3)
        + both(eye(76,80,11,'grape',-1)) + path('plum','M91 83Q96 95 106 85Q99 102 91 83Z'))
      + lift(path('grape','M24 93Q84 106 175 92Q199 111 164 121L150 112Q135 132 114 117Q92 131 78 116Q56 130 44 112Q8 124 24 93Z')
        + path('iris','M23 97L48 101 34 114 21 108ZM51 101L76 104 63 117 50 110ZM81 104L114 103 101 118 83 112ZM119 103L147 100 138 114 117 111ZM151 98L174 95 179 109 164 115Z')
        + gem(100,111,10))
      + spark(164,35,10) + spark(24,65,6) + oval(cream,25,43,4) + oval(cream,185,71,6);
  }


  function frost() {
    const ear = path('grape','M62 71Q37 54 52 9Q81 19 87 63Z')
      + path('rice','M55 15Q72 28 82 57L64 54Z') + path('petal','M57 32L74 55 59 58Z');
    return hinge(115,153,-15,lift(path('grape','M127 170Q199 173 178 108L186 110 170 76 172 60Q127 78 143 126L133 121Z')
      + path('iris','M152 162Q174 137 159 103L175 113 169 100 187 117 175 115Q177 148 152 162Z')
      + path('rice','M143 119L142 85 174 55 174 76 188 109 162 90 165 103 151 94Z')))
      + lift(path('grape','M53 129L82 91 119 108 152 168 129 180 34 175Z')
        + path('rice','M65 98L118 102 138 146 124 141 125 161 110 154 108 181 83 176 78 152 62 171 46 161Z')
        + path('iris','M57 154L76 133 62 162ZM90 178L93 154 109 178Z'))
      + hinge(64,136,-15,path('berry','M84 132L27 100 28 113 4 101 17 128 9 133 61 150Z')
        + path('fire','M56 132L18 119 35 136Z'))
      + hinge(81,115,-11,lift(path('berry','M53 118Q113 140 121 120L113 137 72 145 45 132Z')
        + path('fire','M58 121Q80 136 114 129L95 136 64 131Z') + gem(59,132,7)))
      + hinge(74,61,-15,ear) + hinge(119,68,14,group('translate(-8 9)',flip(ear)))
      + lift(path('iris','M57 54L85 38 86 44 106 33 121 54 139 64 143 83 154 81 143 104 152 103 121 125 73 132 25 103Z')
        + path('rice','M30 96L62 53 78 43 75 52 117 48 137 66 114 68 121 73 96 82 131 88 123 94 144 98 107 118 71 130 25 108Z')
        + path('grape','M36 106L77 113 101 104 67 124 26 110Z')
        + path('plum','M25 102L67 110 94 98 70 117 38 113Z')
        + path('rice','M48 104L63 108 53 116Z')
        + path('grape','M60 75L104 63 85 91 59 93Z')
        + eye(76,81,12,'sea',-1.4) + path('rice','M53 66L62 83 105 63Z')
        + path('grape','M52 66L62 76 88 65 77 62 69 69Z')
        + path('rice','M18 90L69 87 85 99 62 108 26 103Z')
        + path('plum','M15 92Q25 85 38 91L25 104Z') + oval(cream,23,92,2)
        + path('iris','M113 76L142 72 123 82ZM112 102L135 95 119 105Z'));
  }


  function clover() {
    const horn = path('bark','M69 49C34 16-3 57 12 105Q32 147 61 126Q89 99 57 76Q30 64 29 93Q37 77 48 91Q54 105 39 105C19 99 27 43 65 72Z')
      + path('honey','M68 54Q31 21 13 67Q7 98 27 114Q50 130 64 108Q75 86 48 76Q66 87 52 105Q32 118 22 91Q17 36 65 64Z')
      + path('toast','M38 38L31 58 43 56ZM13 67L26 72 22 82ZM16 102L23 104 28 112 21 111ZM44 117L45 109 55 109Z')
      + path('rice','M32 44L20 62 27 57Z');
    const lock = (x,y,r) => oval('rice',x,y,r) + oval('#fffce2',x-r*.22,y-r*.24,r*.62);
    return both(hinge(64,80,14,lift(horn,2)))
      + lift(path('plum','M61 114L40 162 46 177 65 175 72 162H126L137 176 155 175 149 137 123 115Z')
        + lock(60,135,19) + lock(77,149,26) + lock(100,132,21) + lock(127,151,24) + lock(140,133,17)
        + path('fern','M69 147L101 162 131 146 123 160 98 170 76 162Z') + gem(100,165,11))
      + lift(path('plum','M58 60L141 59 149 106 119 145 98 152 79 143 50 105Z')
        + path('bark','M63 84Q85 111 103 97L135 83 114 125 96 135Z')
        + both(eye(79,99,12,'lime',-1.5) + path('plum','M58 78L93 92 90 81Z'))
        + oval('petal',100,128,23,16) + path('plum','M91 122L108 119 101 130Z') + oval(cream,89,130,3,2)
        + path('plum','M99 136L117 130Q108 143 99 136Z'))
      + lift(lock(69,65,16) + lock(86,53,22) + lock(115,53,25) + lock(135,68,14) + lock(99,71,16))
      + hinge(99,36,19,path('fern','M103 44Q79 45 67 16Q92 8 100 37Q106 4 135 12Q128 42 103 44Z')
        + path('lime','M100 41L123 21 114 36ZM72 19L92 27 99 40Z'));
  }

  function prism() {
    // A folding fan of peacock feathers, each attached at the same pivot.
    const feather = path('jade','M99 144C102 106 67 66 77 37Q81 21 100 7Q120 21 124 37C130 68 98 111 101 144Z')
      + path('sea','M100 120Q39 30 100 12Q161 30 100 120Z')
      + path('lime','M100 75Q66 43 100 23Q134 43 100 75Z')
      + oval('honey',100,46,14,18) + oval('grape',100,48,10,13) + oval('plum',100,52,7)
      + spark(96,43,5) + path('mint','M100 73L93 84 99 81 100 112 101 82 107 84Z');
    return lift(repeat(7,i=>turn((i-3)*27,100,142,hinge(100,142,(i-3)*-6,
      group(`translate(100 142) scale(${1-Math.abs(i-3)*.105}) translate(-100 -142)`,feather)))))
      + both(path('plum','M91 155L87 178 62 181 79 185 93 182 100 159Z'))
      + lift(path('grape','M43 156Q62 122 92 125Q84 107 88 90L126 92Q110 113 138 131Q157 149 125 167Q95 177 43 156Z')
        + path('iris','M87 99L108 105Q98 130 128 133L104 156 67 149 91 138Z')
        + path('plum','M45 159Q49 143 69 137Q89 133 109 145L91 161 65 166 73 158Z')
        + path('honey','M59 154L85 141 97 148 85 154Z') + gem(109,134,7))
      + hinge(111,113,18,lift(path('plum','M103 85L85 56 91 54 109 75 108 48 114 47 114 74 129 56 133 59 119 87Z')
        + oval('berry',87,54,6) + oval('honey',111,47,7) + oval('berry',132,55,5)
        + oval('grape',111,91,28,22)
        + path('honey','M128 90L159 100 132 105Z') + path('rice','M128 90L144 95 129 96Z')
        + path('rice','M92 90L99 92 93 85Q126 68 137 93Q119 107 100 98Z')
        + eye(119,92,11,'sea',2) + path('plum','M94 76L113 80 130 72 126 81 110 86Z')));
  }

  function zephyr() {
    const fin = path('berry','M112 80L158 64 154 82 177 86 150 101 164 114 136 127 109 109Z')
      + path('fire','M119 96L153 74 144 90 166 87 143 99 153 114 130 105Z')
      + path('honey','M127 99L154 92 141 101Z');
    return hinge(116,103,25,lift(fin))
      + lift(path('toast','M87 89L88 65 121 45 134 68 129 83 145 117 131 134 161 151C175 201 90 202 105 161Q112 144 132 161Q113 153 118 173Q132 184 143 169Q150 151 102 145Q65 136 87 89Z')
        + path('honey','M101 69L121 52 122 89 137 115 124 136 144 145 152 163 141 151 103 140 81 118Z')
        + path('rice','M97 82C67 89 52 137 117 145Q87 118 104 88Z')
        + path('toast','M64 109L100 102 92 108ZM69 122L102 117 96 124ZM85 137L107 130 106 136Z')
        + gem(120,105,7) + gem(126,119,4))
      + hinge(100,73,13,lift(path('berry','M63 46L48 27 67 33 71 12 91 23 105 5 116 24 140 22 128 45 143 66 115 76Z')
        + path('fire','M66 46L76 23 91 39 105 16 113 38 130 33 117 62Z')
        + path('honey','M24 73L57 60Q61 35 93 33Q124 38 120 69Q118 94 82 84L33 100 20 91Z')
        + path('rice','M30 76L58 68 71 73 26 87Z') + oval('fire',28,86,10,15) + oval('plum',25,86,5,10)
        + oval('fire',83,58,20) + eye(82,58,16,'sea',-1.8) + oval(cream,110,66,4) + oval(cream,102,76,2)
        + path('plum','M94 75L110 72Q104 84 94 75Z')))
      + oval(cream,32,49,7) + oval(cream,20,36,3) + spark(157,49,12) + spark(42,137,7);
  }

  function fizz() {
    const wing = path('sea','M78 101C18 118-16 42 37 45Q63 45 78 101Z')
      + path('mint','M72 94Q45 31 18 60Q16 99 72 94Z')
      + path('rice','M64 88L33 58 48 62ZM54 87L20 74 34 85Z');
    const feeler = path('plum','M88 64Q68 23 44 24L49 16Q80 18 94 60Z') + oval('plum',48,20,7) + oval('honey',46,18,3);
    return both(hinge(83,93,28,lift(wing)) + hinge(75,110,34,group('translate(15 65) scale(.72 .69)',wing)))
      + lift(path('plum','M69 85L138 90Q169 142 108 167L101 189 89 166Q41 142 69 85Z')
        + path('honey','M57 119Q93 138 143 116L140 137Q97 158 61 137ZM65 151Q102 167 133 149Q118 175 87 168Z')
        + path('rice','M72 132L91 137 92 143 78 141Z'))
      + both(hinge(94,60,17,feeler))
      + lift(path('honey','M44 83L51 83Q46 56 76 46L73 35 95 44 107 29 111 41 130 35 126 46Q155 55 151 80L158 78 146 99 151 103 129 111 129 119 107 116 104 124 86 117 65 120 68 110 46 103 54 98Z')
        + path('plum','M50 91Q51 50 83 57L99 72 116 58Q150 50 150 88L128 107H71Z')
        + both(eye(76,84,16,'sea',1.2) + path('honey','M53 56L95 78 91 64 66 52Z') + oval('#ff7c56',62,102,7,3))
        + path('petal','M86 98Q97 102 115 95Q106 117 86 98Z') + path('rice','M91 99L110 97 100 103Z'))
      + both(hinge(71,120,-23,lift(path('plum','M74 114Q67 120 42 127Q25 134 38 143Q61 150 79 121Z')
        + oval('honey',42,134,12) + oval(cream,39,129,4,2)))) + spark(24,163,7);
  }


  function hiss() {
    const coil = path('jade','M23 155Q41 124 75 137Q51 127 48 109L93 107q4 27 56 24Q200 140 176 164Q194 191 84 186Q7 187 23 155Z')
      + path('fern','M29 149Q50 126 100 142Q145 150 166 142Q186 171 57 161L36 175Q12 165 29 149Z')
      + path('lime','M31 155Q35 142 70 145L45 149 55 157ZM66 165L89 170 152 166Q133 180 58 177Z')
      + repeat(4,i=>gem(66+24*i,152+i,6-i*.5));
    const hood = path('jade','M101 158Q4 121 27 60Q38 27 90 30L103 63Z')
      + path('fern','M84 137Q22 103 35 63Q42 44 71 40Z')
      + path('honey','M65 114Q28 74 58 57L79 69Z')
      + oval('jade',57,80,12,16) + gem(57,78,8,'fire');
    return lift(coil) + hinge(112,146,-14,
      both(hinge(96,96,-11,lift(hood)))
      + lift(path('honey','M58 80L142 80 132 131 154 146Q141 164 71 148L74 124Z')
        + path('rice','M78 84L131 80 116 136 132 149 85 145Z')
        + path('toast','M74 111L125 108 99 116ZM81 125L120 123 98 130ZM89 139L123 137 109 143Z'))
      + lift(path('fern','M46 62Q38 30 84 22L106 8 139 38 157 38 148 69 156 79 125 100 76 101 45 81Z')
        + path('lime','M57 42Q110 20 142 57L118 86 71 91Z')
        + both(eye(76,63,16,'fire',1.2) + path('jade','M45 41L96 65 91 54Z') + path('lime','M49 37L93 56 71 34Z'))
        + path('mint','M52 80Q101 69 149 76Q138 110 100 107Q68 108 52 80Z')
        + gem(101,38,13) + path('plum','M62 85L112 93 138 81Q110 112 62 85Z') + oval('jade',92,82,3) + oval('jade',109,82,3))
      + hinge(104,97,25,path('berry','M99 96H107L116 111 141 107 128 114 139 122 112 116Z')));
  }

  function zip() {
    const wing = path('jade','M96 105Q47 89 40 54L49 57Q21 26 27 8Q54 28 101 70Z')
      + path('sea','M88 90L37 25 81 62 96 85Z') + path('mint','M90 94L49 64 68 70ZM78 79L50 45 57 61Z');
    return hinge(90,95,22,group('translate(65 22) rotate(30 94 91) scale(.75 .84)',wing))
      + hinge(77,120,19,lift(path('grape','M81 103Q68 129 6 160L27 161 13 185 57 163 54 178 95 125Z')
        + path('iris','M18 155L70 127 37 155ZM29 171L79 130 63 151Z')
        + path('honey','M51 172L76 141 70 157Z')))
      + lift(path('sea','M53 133Q67 88 116 69L139 87Q140 141 79 149Z')
        + path('rice','M69 143Q99 133 99 90L135 91Q116 145 69 143Z')
        + path('berry','M101 93L139 81 130 113 115 126 111 120 97 122Z')
        + path('petal','M104 96L128 97 109 113Z'))
      + hinge(81,110,29,lift(wing,2))
      + lift(path('plum','M144 69L199 50 153 78Z') + path('honey','M149 70L199 50 159 69Z')
        + path('jade','M92 74L82 40 105 52 99 29 133 51Q155 46 157 76Q144 106 98 92Z')
        + path('sea','M99 60L88 45 114 55 106 35 135 56Q146 51 151 61L111 69Z')
        + path('mint','M106 84L120 70 148 73 156 81 112 95Z')
        + eye(131,73,12,'honey',1.3) + path('jade','M108 59L145 69 127 59Z'))
      + path('fern','M137 197Q160 161 174 137L162 184 197 165 173 192Z')
      + repeat(5,i=>turn(i*72,162,143,path('berry','M161 151Q138 127 165 114Q177 124 161 151Z')))
      + oval('honey',162,143,11) + spark(175,103,8) + spark(181,81,4);
  }

  function briar() {
    const quills = path('plum','M41 156L8 133 27 130 4 102 24 103 8 76 38 80 22 43 55 53 49 24 79 38 82 12 108 35 128 16 128 49 158 38 147 71 175 64 146 145 115 172Z')
      + path('berry','M31 130L17 110 38 118 19 87 45 95 34 57 68 79 59 40 95 67 87 23 113 62 122 31 124 64 145 48 130 95 84 144Z')
      + path('fire','M37 120L18 88 57 120 41 69 82 102 65 47 103 90 93 42 120 77 125 59 134 100 111 143Z')
      + path('honey','M79 92L60 73 79 84ZM90 47L99 58 100 74ZM34 66L41 86 50 84ZM118 68L121 45 126 53Z');
    return hinge(89,131,8,lift(quills))
      + hinge(100,137,-18,group('translate(-8 16)',quills))
      + lift(path('bark','M65 104L143 115 159 160 146 164 150 182 118 181 113 168 80 170 74 183 48 180 60 160Z')
        + path('toast','M58 98Q91 81 120 78Q141 73 156 102L179 120Q147 169 95 167L52 150 46 121Z')
        + path('rice','M66 145L80 108 107 96 117 110 140 100 149 117 177 120Q150 160 115 161Z')
        + eye(111,116,13,'lime',1.5) + oval('berry',94,131,9,4)
        + path('plum','M122 135L148 138 159 129Q142 152 122 135Z') + oval('plum',174,119,14,10)
        + oval(glint,178,116,4,2) + gem(67,127,6))
      + hinge(84,100,-27,lift(oval('toast',75,97,19,18) + oval('petal',76,100,12)))
      + hinge(86,141,18,path('plum','M67 144Q88 126 104 151L120 161 119 152Q95 185 67 144Z'));
  }

  function crag() {
    // Stone giant tending a sprout.
    const fist = path('plum','M66 105L21 96 12 121 21 139 6 150 17 176 42 181 62 166 54 136 67 130Z')
      + path('grape','M68 98L36 88 15 97 15 116 38 127 59 120ZM17 131L42 127 60 146 52 167 27 173 6 152Z')
      + path('iris','M14 104L36 91 63 102 41 111ZM17 131L42 129 59 146 31 142 8 151Z')
      + path('plum','M47 108L58 103 56 117 43 123ZM36 148L55 142 43 150 48 163 34 167Z') + gem(27,154,6);
    return lift(path('plum','M64 92L139 88 147 151 136 182 106 185 101 165 91 184 59 182 54 153Z')
      + path('grape','M57 116L95 101 144 107 125 151 81 154Z')
      + path('iris','M60 157L90 155 93 168 53 170ZM106 156L129 155 147 169 111 170Z') + gem(100,135,14))
      + both(hinge(69,110,18,lift(fist)))
      + hinge(100,115,-12,lift(path('plum','M49 61L86 26 142 38 158 72 139 112 106 124 64 112Z')
        + path('grape','M46 64L76 32 125 37 148 56 129 100 91 111 57 97Z')
        + path('iris','M49 61L77 33 122 40 136 58 108 52 87 63Z')
        + path('plum','M53 64L92 76 141 62 124 93 74 94Z')
        + path('honey','M64 72L81 78 82 88 68 87ZM103 77L129 69 116 87 104 87Z')
        + path(cream,'M67 74L79 80 78 85 70 84ZM108 78L122 74 114 84 108 84Z')
        + path('plum','M84 100L119 93 102 104Z')
        + path('fern','M44 63L68 29 110 25 136 35 141 51 119 48 109 59 100 45 85 49 74 42Z')
        + path('lime','M61 47L74 30 110 28 130 37 111 36 90 43 84 36Z')
        + hinge(98,39,27,path('fern','M96 38Q94 22 64 12Q94 4 100 24Q105 2 137 9Q116 32 101 28L100 41Z')
          + path('lime','M96 24L72 12 87 14ZM104 23L134 10 109 12Z'))))
      + spark(33,65,9) + spark(160,39,7);
  }


  // The keys are the existing 23 protocol tokens, in original shuffle order.
  // An older host can still deal any subset. Only its public keys reach the art.
  const cast = new Map([
    ['cat',      ['Moonwing', moonwing, 'sun']],
    ['dog',      ['Cinder',   cinder,   'rose']],
    ['bear',     ['Pip',      pip,      'sun']],
    ['panda',    ['Bramble',  bramble,  'sun']],
    ['rabbit',   ['Flare',    flare,    'dawn']],
    ['fox',      ['Swirl',    swirl,    'sun']],
    ['pig',      ['Vex',      vex,      'rose']],
    ['frog',     ['Ripple',   ripple,   'dawn']],
    ['mouse',    ['Bolt',     bolt,     'sun']],
    ['koala',    ['Morel',    morel,    'dawn']],
    ['lion',     ['Blade',    blade,    'rose']],
    ['tiger',    ['Pinch',    pinch,    'dawn']],
    ['monkey',   ['Twist',    twist,    'rose']],
    ['elephant', ['Wisp',     wisp,     'sun']],
    ['owl',      ['Frost',    frost,    'rose']],
    ['penguin',  ['Clover',   clover,   'rose']],
    ['chick',    ['Prism',    prism,    'sun']],
    ['cow',      ['Zephyr',   zephyr,   'dawn']],
    ['octopus',  ['Fizz',     fizz,     'rose']],
    ['whale',    ['Hiss',     hiss,     'rose']],
    ['turtle',   ['Zip',      zip,      'sun']],
    ['unicorn',  ['Briar',    briar,    'sun']],
    ['dino',     ['Crag',     crag,     'sun']]
  ]);
  const kinds = [...cast.keys()], name = k => cast.get(k)?.[0] || 'Mystery';
  const prints = new Map();
  function puppet(k) {
    if (!cast.has(k)) return '';
    if (!prints.has(k)) {
      const shapes = cast.get(k)[1]();
      prints.set(k, `<svg aria-hidden="true" class="puppet" viewBox="0 0 200 200">${shapes}</svg>`);
    }
    return prints.get(k);
  }
  function face(k, label = true) {
    const tint = cast.get(k)?.[2] || 'sun';
    return `<span class="face ${tint}${label ? '' : ' pocket'}"><span class="light"></span>
      <span class="actor">${puppet(k)}</span>${label ? Paper.word(name(k)) : ''}</span>`;
  }
  const back = () => '<span class="back" aria-hidden="true"></span>';
  const definitions = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${defs}</defs></svg>`;
  // Table seats keep their old wire values, but never request a portrait here.
  window.TGArt = { plain: true, kinds, name, face, back, puppet, definitions, svg: () => '', tint: () => '' };
})();
