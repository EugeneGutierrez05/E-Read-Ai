const coverScenes = [
  ['pride and prejudice', '#b5655b', '#452f48', '<path d="M92 290h216V190L200 112 92 190z" fill="#f3d9b2"/><path d="M72 196 200 98l128 98-18 20-110-84-110 84z" fill="#693e50"/><rect x="174" y="220" width="52" height="70" rx="26" fill="#c17a60"/><path d="M116 290v-56h38v56m92 0v-56h38v56" fill="#73536a"/><circle cx="92" cy="128" r="13" fill="#e99c88"/><circle cx="308" cy="146" r="10" fill="#e99c88"/>'],
  ['emma', '#d2a35f', '#685044', '<path d="M112 296c-42-55-23-119 22-145 15 34 8 54-3 72 38-42 91-50 144-35-16 24-37 38-62 48 32-2 59 12 76 35-49 2-93 10-131 25z" fill="#f3d59b"/><path d="M185 270c-17-31-5-67 16-83 16 24 15 48 5 64 28-14 56-8 71 8-29 5-57 14-83 29z" fill="#ba665b"/><path d="M186 272c-9-24 0-44 15-54 8 16 7 28 2 38 16-8 31-4 40 6-16 3-32 8-46 17z" fill="#e9a47c"/>'],
  ['frankenstein', '#596d83', '#252b42', '<path d="M190 102h20l-16 67h38l-60 92 15-68h-37z" fill="#ffe18b"/><path d="M122 302v-55h24v-34h35v34h38v-34h35v34h24v55z" fill="#283444"/><path d="M158 248v-45m84 45v-45m-52 97v-42h24v42" stroke="#adc1c5" stroke-width="7"/><path d="M109 311h182" stroke="#d1d8cc" stroke-width="4"/>'],
  ['dracula', '#6b3f58', '#211f3e', '<circle cx="277" cy="139" r="49" fill="#f4d99f"/><path d="M75 300h250V227H75zM102 227v-86l29 28 30-56 34 50 32-73 35 65 34-34v106" fill="#302b48"/><path d="M172 300v-52h56v52" fill="#b05d62"/><path d="M115 179h22m42-20h20m55-4h22" stroke="#f4d99f" stroke-width="5"/>'],
  ['time machine', '#3d7381', '#25354f', '<circle cx="200" cy="210" r="101" fill="none" stroke="#f2d394" stroke-width="13"/><circle cx="200" cy="210" r="77" fill="#497d85" stroke="#d8b979" stroke-width="5"/><path d="M200 148v64l46 28" fill="none" stroke="#fff0c8" stroke-width="10" stroke-linecap="round"/><path d="M200 116v14m0 160v14m-98-94h14m168 0h14" stroke="#fff0c8" stroke-width="7"/>'],
  ['war of the worlds', '#a65344', '#302c48', '<circle cx="274" cy="146" r="58" fill="#e07856"/><path d="M83 300 128 191l33 43 31-76 38 83 34-50 53 109z" fill="#343347"/><path d="M173 278v-91m0 29-34 25m34-15 33 17m37 49v-70m0 22-27 21m27-10 29 18" stroke="#dfbd79" stroke-width="8" stroke-linecap="round"/><circle cx="103" cy="129" r="4" fill="#fff1ce"/><circle cx="160" cy="116" r="3" fill="#fff1ce"/>'],
  ['alice', '#64928b', '#334e62', '<path d="M101 284c-15-57 10-101 52-113l-10-66c-2-17 20-23 27-7l24 58c8-4 18-6 28-5l20-60c6-18 29-11 25 7l-10 67c38 17 57 57 44 119z" fill="#f2e5c7"/><circle cx="177" cy="208" r="5" fill="#4a5360"/><circle cx="229" cy="208" r="5" fill="#4a5360"/><path d="M184 228q19 15 38 0" fill="none" stroke="#ba7469" stroke-width="5"/><path d="M91 300h48m122 0h48" stroke="#e4b987" stroke-width="8"/><circle cx="106" cy="267" r="24" fill="#c66d67"/>'],
  ['sherlock', '#647d78', '#30444b', '<path d="M138 148c0-47 124-47 124 0l-14 36h-96z" fill="#d2b37b"/><path d="M126 184h148l-24 16H150z" fill="#b18c60"/><circle cx="200" cy="238" r="58" fill="none" stroke="#f0d7a1" stroke-width="12"/><path d="m242 280 51 51" stroke="#f0d7a1" stroke-width="15" stroke-linecap="round"/><path d="M166 238h68m-34-34v68" stroke="#d6e0d0" stroke-width="4" opacity=".8"/>'],
  ['moby dick', '#39818a', '#203e58', '<path d="M73 258c28-65 93-100 176-82 29 7 53 22 75 37l30-13-19 38 24 27-38-10c-39 44-98 59-154 39-41-14-73-13-94-36z" fill="#e9e2ca"/><path d="M72 281q32-20 64 0t64 0 64 0 64 0" fill="none" stroke="#7bd0c2" stroke-width="9"/><path d="M95 313q32-20 64 0t64 0 64 0 64 0" fill="none" stroke="#7bd0c2" stroke-width="7" opacity=".7"/><circle cx="287" cy="218" r="5" fill="#263e4c"/>'],
  ['tom sawyer', '#60876d', '#2c5360', '<path d="M73 286q42-57 84 0t84 0 84 0" fill="#78b8a5"/><path d="M87 244h210l-34 45H122z" fill="#e8c486"/><path d="M152 242v-68h72v68m-86-68h100l-50-47z" fill="#f4e3bf"/><path d="M163 207h20m20 0h20" stroke="#55706c" stroke-width="9"/><path d="M103 298v-82m195 82v-82" stroke="#9ab786" stroke-width="8"/>'],
  ['treasure island', '#d2a353', '#435d52', '<path d="M72 264q49-43 96-12 30-59 83-45 38 10 77 57l-41 42H111z" fill="#4f806b"/><path d="M149 226q29-91 74-8" fill="#84a46f"/><path d="M200 159v110m-46-67h92m-79-32 66 66m0-66-66 66" stroke="#f4d893" stroke-width="5"/><circle cx="200" cy="213" r="56" fill="none" stroke="#f4d893" stroke-width="4"/><path d="m190 190 27 22-32 17z" fill="#e9a35f"/>'],
  ['art of war', '#ba5d49', '#4b3544', '<path d="m125 126 151 158m-12-176L112 278" stroke="#e8d1a2" stroke-width="14" stroke-linecap="round"/><path d="m117 119 23 23m131-42-23 23m-149 160 26-9m151 13-27-13" stroke="#f4e5c4" stroke-width="7"/><circle cx="200" cy="207" r="81" fill="none" stroke="#e5a96c" stroke-width="4"/><path d="M200 106v-20m0 242v-20m101-101h20M79 207h20" stroke="#e5a96c" stroke-width="5"/>'],
  ['meditations', '#9d7953', '#394b50', '<path d="M95 291V154h39v137m31 0V125h39v166m31 0V154h39v137m31 0V125h31v166" fill="#e6d3ad"/><path d="M82 296h236m-205-15h174M84 146h234l-117-61z" fill="#c69e68"/><circle cx="201" cy="190" r="31" fill="#d9b779" opacity=".7"/>'],
  ['the prince', '#854c55', '#382d45', '<path d="m112 256 18-104 52 54 20-94 36 94 52-54 18 104z" fill="#e9c779"/><path d="M124 264h152v32H124z" fill="#d4aa63"/><circle cx="130" cy="142" r="13" fill="#f2e5c8"/><circle cx="202" cy="103" r="14" fill="#f2e5c8"/><circle cx="278" cy="142" r="13" fill="#f2e5c8"/><path d="M154 274h90" stroke="#88505a" stroke-width="7"/>'],
  ['noli me tangere', '#55806f', '#344451', '<circle cx="273" cy="135" r="45" fill="#f0c66f"/><path d="M79 294h242V206H79zM104 206v-76l33 31 27-46 37 41 35-55 37 43 23-26v88" fill="#e0c49a"/><path d="M177 294v-52h45v52m-84-69h29m103 0h27" fill="#7a5960"/><path d="M91 187q20-50 39 0m176 2q20-51 39 0" fill="none" stroke="#8eb18a" stroke-width="9"/>'],
  ['count of monte cristo', '#456d7d', '#2d374e', '<path d="M74 288q45-54 90-4 36-72 80-20 38-44 82 22z" fill="#62927d"/><path d="M101 245h190l-33 42H130z" fill="#d9bd8f"/><path d="M192 243v-99l-61 88h61m0-71 65 71h-65" fill="#f1e4c8"/><path d="M76 309q35-18 70 0t70 0 70 0 42 0" fill="none" stroke="#79c4bd" stroke-width="7"/>'],
  ['great expectations', '#71818a', '#414354', '<path d="M80 285h241v-86H80zM107 199v-70h48v70m29 0v-95h59v95m27 0v-71h39v71" fill="#d1c5aa"/><path d="m86 131 44-34 45 34m38-28 31-24 33 24" fill="none" stroke="#e5d7b8" stroke-width="8"/><path d="M173 285v-56h53v56" fill="#776e72"/><path d="M66 303h269" stroke="#bac1b3" stroke-width="5" opacity=".8"/>'],
  ['crime and punishment', '#9d5b4b', '#463344', '<path d="M95 293h210m-184 0v-99m158 99v-99m-190-6h214m-190 0 83-56 83 56" fill="none" stroke="#e1c58f" stroke-width="9"/><path d="M153 205h94m-47-57v57" stroke="#e1c58f" stroke-width="7"/><path d="M133 210q-28 35 0 53 28-18 0-53m134 0q-28 35 0 53 28-18 0-53" fill="#d2a765"/><circle cx="200" cy="122" r="17" fill="#e58a6b"/>'],
  ['picture of dorian gray', '#626d7a', '#342b43', '<rect x="113" y="100" width="174" height="205" rx="8" fill="#d8bd83"/><rect x="127" y="114" width="146" height="177" rx="4" fill="#4b5061"/><path d="M171 260c-10-42 2-93 29-112 28 20 41 70 29 112z" fill="#c29b79"/><circle cx="199" cy="167" r="25" fill="#e0bd99"/><path d="M176 170q22-23 47-3" fill="none" stroke="#5a4653" stroke-width="7"/><path d="M97 92h206M97 313h206" stroke="#f0d99c" stroke-width="7"/>'],
  ['wuthering heights', '#667778', '#343947', '<path d="M70 291 145 179l45 64 45-111 95 159z" fill="#728478"/><path d="M105 291q31-81 95-59 48-40 96 59z" fill="#4d5960"/><path d="M185 232v-47h30v47m-38-47h47l-24-26z" fill="#d4bd96"/><circle cx="284" cy="127" r="28" fill="#eee0bd"/><path d="M83 300q44-25 88 0t88 0 63 0" fill="none" stroke="#c6b89c" stroke-width="5"/>'],
];

const coverPalettes = {
  Romance: [['#d27a72', '#713d54'], ['#c86f78', '#57334f'], ['#e1a47d', '#75445a']],
  'Science Fiction': [['#557f91', '#30364f'], ['#486f9a', '#282c54'], ['#498c91', '#2b4260']],
  Horror: [['#76506b', '#332b49'], ['#874f55', '#30253f'], ['#5b526f', '#28283f']],
  Fantasy: [['#658c80', '#354c5c'], ['#678d69', '#34485a'], ['#8575a0', '#3a3b59']],
  Mystery: [['#69857e', '#344950'], ['#557881', '#2e3e55'], ['#8a765e', '#3e3a50']],
  Adventure: [['#c19454', '#435d53'], ['#d08251', '#485747'], ['#b98966', '#384c64']],
  Philosophy: [['#a8875d', '#465451'], ['#9b7955', '#414b58'], ['#b29b6b', '#495249']],
  Politics: [['#9d5d62', '#483449'], ['#77617d', '#37334f'], ['#9d7953', '#493e4a']],
  'Classic Literature': [['#936c61', '#493b4e'], ['#997257', '#4c4a59'], ['#7d7562', '#3e4752']],
  History: [['#a56d4f', '#493a4b'], ['#b08956', '#45504c'], ['#8a6758', '#3c4558']],
  Children: [['#76a18a', '#4c5c68'], ['#d08a66', '#584c6a'], ['#6796a1', '#394f67']],
  Travel: [['#648c8b', '#334759'], ['#d19c63', '#4b5a5b'], ['#7285a1', '#38465c']],
  Poetry: [['#8976a0', '#41405a'], ['#b37a82', '#554254'], ['#758e9c', '#39495b']],
  Drama: [['#a25559', '#46324c'], ['#8f5c7d', '#3d3454'], ['#b27450', '#49374b']],
  Science: [['#4c8b91', '#334765'], ['#548477', '#304a59'], ['#697eaa', '#3c4263']],
};

const coverArt = {
  Romance: '<path d="M200 270C90 205 128 119 181 151c12 7 19 19 19 31 0-12 7-24 19-31 53-32 91 54-19 119z" fill="#edb2a1"/><path d="M200 270c-7-43 3-83 27-111m-27 111c-15-32-37-49-62-57m64 51c18-21 39-32 64-34" fill="none" stroke="#d7d29d" stroke-width="8" stroke-linecap="round"/><path d="M134 198q-14-27 5-39 20 15 5 39m102-45q-9-27 14-34 15 21-4 39" fill="#91aa83"/>',
  'Science Fiction': '<circle cx="207" cy="198" r="65" fill="#edb66c"/><path d="M145 201q61-42 126-8m-135 35q65-38 129-5" fill="none" stroke="#f7ddab" stroke-width="8" opacity=".8"/><path d="M200 105c-24 35-37 75-37 119 0 22 17 40 37 40s37-18 37-40c0-44-13-84-37-119z" fill="#d9e7df"/><path d="m200 105 19 42h-38z" fill="#e97862"/><circle cx="200" cy="193" r="12" fill="#567f91"/><path d="m177 252-23 42 42-19m27-23 23 42-42-19" fill="#e8a56a"/><circle cx="92" cy="133" r="5" fill="#fff0c8"/><circle cx="301" cy="142" r="4" fill="#fff0c8"/><circle cx="102" cy="275" r="4" fill="#fff0c8"/>',
  Horror: '<circle cx="281" cy="137" r="54" fill="#f1d59d"/><path d="M76 291h250v-82l-33 20v-61l-38 41-28-67-36 58-34-41-31 50-28-22z" fill="#322d4a"/><path d="M167 291v-56h66v56" fill="#bb6867"/><path d="M93 204q18-36 36 0m143-7q18-36 36 0" fill="none" stroke="#d9d4c2" stroke-width="5"/><path d="M116 124q14-18 28 0m102 5q14-18 28 0" fill="none" stroke="#f2e5c8" stroke-width="4"/>',
  Fantasy: '<path d="M78 290 142 184l35 44 49-104 48 104 48-55 34 117z" fill="#718a83"/><path d="M111 290v-66h38v66m5-66v-54h35v54m-31-54 14-29 14 29m38 149v-88h44v88m-22-88v-37l18 37" fill="#ebd39b"/><path d="M99 290h218" stroke="#f0dbad" stroke-width="6"/><path d="M102 153q35-34 70 0m75-28q30-28 60 0" fill="none" stroke="#e8c98c" stroke-width="5"/><circle cx="280" cy="161" r="10" fill="#eea878"/>',
  Mystery: '<circle cx="174" cy="194" r="63" fill="none" stroke="#f1d59d" stroke-width="13"/><path d="m220 242 64 64" stroke="#f1d59d" stroke-width="18" stroke-linecap="round"/><path d="M135 197c18-34 59-34 78 0m-68 20c13-23 45-23 58 0m-48 18c9-13 29-13 38 0" fill="none" stroke="#d6e3d2" stroke-width="5" stroke-linecap="round"/><circle cx="286" cy="132" r="6" fill="#f1d59d"/><circle cx="112" cy="120" r="4" fill="#fff0c8"/><circle cx="304" cy="267" r="4" fill="#fff0c8"/>',
  Adventure: '<path d="M69 277q49-61 99-14 38-90 83-26 39-53 80 37z" fill="#668976"/><path d="M150 238V135l102 103z" fill="#ead6a8"/><path d="M148 239 91 286h177l-18-47z" fill="#e9a75f"/><path d="M111 285q43-22 86 0t86 0" fill="none" stroke="#8bd0c4" stroke-width="9"/><path d="M200 157v-43m-34 33h68" stroke="#f7e5bd" stroke-width="5"/>',
  Philosophy: '<path d="M93 282h214m-187-12v-98h30v98m28 0V146h36v124m29 0v-98h30v98" fill="none" stroke="#ecd6a7" stroke-width="12"/><path d="M91 166h218l-109-70z" fill="#d7b978"/><path d="M200 299q-43-48 0-85 43-37 0-82" fill="none" stroke="#8dd0be" stroke-width="8"/><circle cx="200" cy="127" r="14" fill="#fff0c8"/>',
  Politics: '<path d="M94 288h212M116 279V164m168 115V164m-188-8h208m-184 0 80-55 80 55" fill="none" stroke="#ead5a9" stroke-width="9"/><path d="M200 119v95m-47-44h94" stroke="#f3d08b" stroke-width="7"/><path d="M145 174q-30 38 0 59 30-21 0-59m110 0q-30 38 0 59 30-21 0-59" fill="#e6a76c"/><circle cx="200" cy="118" r="13" fill="#fff0c8"/>',
  'Classic Literature': '<path d="M104 272q48-29 96 0 48-29 96 0v34q-48-28-96 0-48-28-96 0z" fill="#ead7ad"/><path d="M200 274v32m-77-22q32-16 61-4m53 4q28-12 61 4" fill="none" stroke="#8d685d" stroke-width="5"/><path d="M202 252c39-42 56-88 45-132-35 22-59 58-67 104m22 13c-20-27-49-43-83-45 12 34 37 57 80 67" fill="#dfbd82"/><path d="M197 272 255 116" stroke="#f5e5c5" stroke-width="5"/>',
  History: '<circle cx="278" cy="139" r="38" fill="#f0d39a"/><path d="M79 285h242m-217-9v-99h34v99m25 0V142h40v135m30 0v-99h34v99" fill="none" stroke="#e7d4ab" stroke-width="11"/><path d="M92 177h218l-109-65z" fill="#c99d65"/><path d="M92 295h217" stroke="#7fd0bf" stroke-width="8"/>',
  Children: '<path d="M89 283q14-66 66-59 7-69 70-67 55 2 66 61 40 5 34 65z" fill="#e8c486"/><path d="M148 280v-48h46v48m35 0v-60h43v60" fill="#a96e65"/><circle cx="200" cy="177" r="18" fill="#f6e8c7"/><path d="M200 155v44m-22-22h44" stroke="#89a980" stroke-width="5"/><path d="M112 148q-22-20 0-41 22 21 0 41zm179 5q-20-19 0-39 20 20 0 39z" fill="#f3d29a"/><circle cx="119" cy="260" r="8" fill="#f2a987"/><circle cx="292" cy="248" r="7" fill="#f2a987"/>',
  Travel: '<path d="M72 284 142 180l43 53 51-85 93 136z" fill="#77928a"/><path d="m156 160 44 14-44 14 11-14z" fill="#f1d29a"/><path d="M101 290q46-25 92 0t92 0" fill="none" stroke="#83cfc0" stroke-width="9"/><circle cx="280" cy="132" r="29" fill="#f0d39a"/><path d="M103 143h58m-29-29v58" stroke="#f4e4bc" stroke-width="5"/>',
  Poetry: '<path d="M112 290q41-41 82 0m13 0q40-41 81 0" fill="none" stroke="#e8d6a8" stroke-width="7"/><path d="M192 267c32-53 56-102 59-156-41 29-70 74-81 139m29 9c-21-26-50-41-86-42 13 32 41 52 82 62" fill="#e9c78e"/><path d="M198 271 248 116" stroke="#fff0c8" stroke-width="5"/><circle cx="278" cy="142" r="29" fill="none" stroke="#f0d9aa" stroke-width="5"/><circle cx="113" cy="145" r="5" fill="#f7e7c7"/>',
  Drama: '<path d="M91 119q89-38 178 0v164q-89-38-178 0z" fill="#bf6864"/><path d="M309 119q-89-38-178 0v164q89-38 178 0z" fill="#713f5e"/><path d="M105 138v-26m190 26v-26" stroke="#efd6a5" stroke-width="8"/><path d="M137 196q27-24 54 0v43q-27 23-54 0z" fill="#f2d9a1"/><path d="M210 197q27-24 54 0v43q-27 23-54 0z" fill="#d3a16f"/><path d="M149 215h29m43 1h29" stroke="#70445a" stroke-width="4"/>',
  Science: '<circle cx="200" cy="202" r="12" fill="#f7e5ba"/><ellipse cx="200" cy="202" rx="93" ry="38" fill="none" stroke="#d8e5c9" stroke-width="7"/><ellipse cx="200" cy="202" rx="93" ry="38" transform="rotate(60 200 202)" fill="none" stroke="#eebc78" stroke-width="7"/><ellipse cx="200" cy="202" rx="93" ry="38" transform="rotate(-60 200 202)" fill="none" stroke="#91d0bf" stroke-width="7"/><path d="M126 284h148m-112-2v-60h77v60m-54-60v-36h31v36" fill="none" stroke="#f0d9a8" stroke-width="7"/><circle cx="285" cy="130" r="7" fill="#fff0c8"/>',
};

function coverSvg(book) {
  const title = String(book.title ?? '');
  const category = String(book.category ?? 'Classic Literature');
  const titleKey = title.toLowerCase();
  const scene = coverScenes.find(([key]) => titleKey.includes(key));
  const artKey = Object.keys(coverArt).find((key) => key.toLowerCase() === category.toLowerCase()) || 'Classic Literature';
  let titleHash = 0;
  for (let index = 0; index < title.length; index++) {
    titleHash = (titleHash * 31 + title.charCodeAt(index)) >>> 0;
  }
  const palettes = coverPalettes[artKey];
  const palette = palettes[titleHash % palettes.length];
  const [start, end] = scene ? [scene[1], scene[2]] : palette;
  const art = scene ? scene[3] : coverArt[artKey];
  const escapeXml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[char]);
  const titleWords = title.trim().split(/\s+/).filter(Boolean);
  const titleLines = [];
  let line = '';
  let titleTruncated = false;
  for (const word of titleWords) {
    if (line && `${line} ${word}`.length > 23) {
      if (titleLines.length === 3) {
        titleLines.push(line);
        titleTruncated = true;
        break;
      }
      titleLines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line && titleLines.length < 4) titleLines.push(line);
  if (titleTruncated) {
    let lastLine = titleLines[3].replace(/[ ,.]+$/, '');
    while (`${lastLine}...`.length > 23) lastLine = lastLine.slice(0, -1).trimEnd();
    titleLines[3] = `${lastLine}...`;
  }
  const titleLineHeight = titleLines.length > 3 ? 26 : 29;
  const titleFontSize = titleLines.length > 3 ? 22 : titleLines.length > 1 ? 25 : 27;
  const titleStartY = 450 - ((titleLines.length - 1) * titleLineHeight) / 2;
  const titleText = titleLines.map((text, index) =>
    `<tspan x="200" dy="${index ? titleLineHeight : 0}">${escapeXml(text)}</tspan>`).join('');
  const artLabel = scene ? 'title-specific' : artKey.toLowerCase().replace(/\s+/g, '-');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
    <defs>
      <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${start}"/><stop offset="1" stop-color="${end}"/>
      </linearGradient>
      <radialGradient id="glow"><stop stop-color="#fff1c8" stop-opacity=".45"/><stop offset="1" stop-color="#fff1c8" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="400" height="600" rx="18" fill="url(#cover)"/>
    <circle cx="200" cy="208" r="170" fill="url(#glow)"/>
    <rect x="24" y="24" width="352" height="552" rx="12" fill="none" stroke="#f5e5c5" stroke-opacity=".62" stroke-width="2"/>
    <text x="200" y="65" fill="#f8e9c9" font-family="Arial,sans-serif" font-size="13" letter-spacing="4" text-anchor="middle">E-READ CLASSICS</text>
    <g data-cover-art="${artLabel}">${art}</g>
    <path d="M58 386h284" stroke="#f2dfb6" stroke-opacity=".6"/>
    <text x="200" y="${titleStartY}" fill="#fff8e9" font-family="Georgia,serif" font-size="${titleFontSize}" font-weight="700" text-anchor="middle">${titleText}</text>
    <text x="200" y="524" fill="#f4e5c8" font-family="Arial,sans-serif" font-size="17" text-anchor="middle">${escapeXml(book.author)}</text>
    <text x="200" y="553" fill="#f2d99f" font-family="Arial,sans-serif" font-size="13" letter-spacing="2" text-anchor="middle">${escapeXml(category.toUpperCase())}</text>
  </svg>`;
}

module.exports = coverSvg;
