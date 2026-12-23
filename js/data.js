import verb from './q-verb.js';
import rel from './q-rel.js';
import rest from './q-rest.js';

// 문법 항목과 문제. 문장은 모두 새로 썼다(기출 문장을 옮기지 않는다).
// 문제 형식: pick 둘 중 고르기 / blank 빈칸 4지선다 / error 틀린 곳 찾기(수능 29번형) / order 어순 배열
export const AREAS = {
  verb: { n: '준동사', stat: '보컬' }, tense: { n: '시제와 태', stat: '댄스' }, rel: { n: '관계사', stat: '팀워크' }, agr: { n: '수 일치', stat: '무대 매너' },
  str: { n: '문장 구조', stat: '작곡' }, mood: { n: '가정법과 조동사', stat: '연기' }, etc: { n: '대명사, 형용사와 부사', stat: '예능감' },
};
// 배우는 순서대로. bad → good 은 개념 카드의 예문이고 *별표* 안이 핵심이다
export const POINTS = [
  { id: 'finite', area: 'verb', n: '동사 자리와 준동사 자리', rule: '문장(절)마다 진짜 동사가 하나 필요해요. -ing, to부정사, 과거분사만으로는 동사 자리를 채울 수 없어요.', bad: 'The song playing on the radio *being* popular.', good: 'The song playing on the radio *is* popular.' },
  { id: 'whatthat', area: 'rel', n: 'what과 that', rule: 'what 뒤에는 주어나 목적어가 빠진 문장이 와요. 접속사 that 뒤에는 빠진 것이 없는 완전한 문장이 와요.', bad: '*That* I need is more practice.', good: '*What* I need is more practice.' },
  { id: 'longsubj', area: 'agr', n: '긴 주어의 수 일치', rule: '주어를 꾸미는 말은 괄호로 묶고, 맨 앞의 핵심 명사에 동사를 맞춰요.', bad: 'The lights on the stage *is* bright.', good: 'The *lights* on the stage *are* bright.' },
  { id: 'gerund', area: 'verb', n: '주어 자리의 동명사', rule: '뒤에 문장의 동사가 따로 있으면, 맨 앞의 동사는 주어예요. 동명사(-ing)나 to부정사로 바꿔야 해요.', bad: '*Sing* every day makes your voice stronger.', good: '*Singing* every day makes your voice stronger.' },
  { id: 'relwhere', area: 'rel', n: '관계부사와 전치사+관계대명사', rule: 'which 뒤에는 불완전한 문장, where나 on which 뒤에는 완전한 문장이 와요.', bad: 'the room *which* we practice', good: 'the room *where* we practice, the room *in which* we practice' },
  { id: 'passive', area: 'tense', n: '능동태와 수동태', rule: '주어가 그 일을 하면 능동, 당하거나 받으면 수동(be + 과거분사)이에요.', bad: 'The song will *play* at the end by the band.', good: 'The song will *be played* at the end by the band.' },
  { id: 'participle', area: 'verb', n: '분사구문', rule: '주어가 직접 하면 -ing, 당하면 과거분사를 써요. 생략된 주어가 누구인지 먼저 찾아보세요.', bad: '*Seeing* from the back, the stage looks small.', good: '*Seen* from the back, the stage looks small.' },
  { id: 'whose', area: 'rel', n: '소유격 관계대명사 whose', rule: 'whose 뒤에는 관사 없는 명사가 바로 붙고, "그 사람의 ~"라는 뜻이 돼요.', bad: 'a singer *who* voice is unique', good: 'a singer *whose* voice is unique' },
  { id: 'parallel', area: 'str', n: '병렬 구조', rule: 'and, or, but으로 이어지는 말은 같은 형태로 맞춰요.', bad: 'She sings, dances, and *acting*.', good: 'She sings, dances, and *acts*.' },
  { id: 'partof', area: 'agr', n: 'one of와 부분 표현', rule: 'one of 복수명사는 단수 취급해요. 분수, most, some of 뒤에서는 of 다음 명사에 맞춰요.', bad: 'One of the members *are* sick.', good: '*One* of the members *is* sick.' },
  { id: 'perfect', area: 'tense', n: '과거와 현재완료', rule: 'in 2019, yesterday, ago처럼 끝난 시점이 있으면 과거, since처럼 지금까지 이어지면 현재완료를 써요.', bad: 'We *have met* him yesterday.', good: 'We *met* him yesterday.' },
  { id: 'reflexive', area: 'etc', n: '재귀대명사', rule: '주어와 목적어가 같은 사람이면 목적어에 -self, -selves를 써요.', bad: 'He looked at *him* in the mirror and smiled at his new hair.', good: 'He looked at *himself* in the mirror and smiled at his new hair.' },
  { id: 'if3', area: 'mood', n: '가정법 과거완료', rule: '과거에 일어나지 않은 일을 상상할 때는 If + had p.p., 주어 + would have p.p.를 써요. If를 빼면 Had가 앞으로 나와요.', bad: 'If I had practiced, I *would win*.', good: 'If I *had practiced*, I *would have won*.' },
  { id: 'should', area: 'mood', n: '제안, 요구 동사 뒤의 동사원형', rule: 'suggest, recommend, insist 뒤의 that절이 "~해야 한다"는 뜻이면 (should) + 동사원형을 써요.', bad: 'They suggested that he *takes* a break.', good: 'They suggested that he *(should) take* a break.' },
  { id: 'adjadv', area: 'etc', n: '형용사와 부사 자리', rule: 'look, sound, feel이 "~하게 보이다, 들리다"라는 뜻이면 형용사, 동작을 꾸미면 부사를 써요.', bad: 'Your voice sounds *greatly*.', good: 'Your voice sounds *great*.' },
  { id: 'ptcadj', area: 'verb', n: '명사를 꾸미는 분사', rule: '명사가 직접 하면 -ing, 당하면 과거분사로 꾸며요. "~하고 있는"인지 "~된"인지 우리말로 바꿔 보세요.', bad: 'a *breaking* window on the floor', good: 'a *broken* window on the floor' },
  { id: 'relpro', area: 'rel', n: '관계대명사 고르기', rule: '사람은 who, 사물은 which를 써요. that은 둘 다 되고, what은 앞에 꾸밀 명사가 있으면 쓸 수 없어요.', bad: 'the only thing *what* I want', good: 'the only thing *that* I want' },
  { id: 'relverb', area: 'agr', n: '관계절 속 동사의 수 일치', rule: 'who, which, that이 주어 역할을 하면 동사는 앞의 명사에 맞춰요.', bad: 'people who *lives* near the sea', good: '*people* who *live* near the sea' },
  { id: 'toger', area: 'verb', n: 'to부정사와 동명사 목적어', rule: 'enjoy, avoid, finish, mind 뒤에는 -ing, want, decide, plan, agree 뒤에는 to부정사가 와요.', bad: 'I enjoy *to sing*.', good: 'I enjoy *singing*. I want *to sing*.' },
  { id: 'novoice', area: 'tense', n: '수동태로 쓰지 않는 동사', rule: 'happen, appear, disappear, remain, rise처럼 목적어가 없는 동사는 수동태로 쓸 수 없어요.', bad: 'The accident *was happened* at night.', good: 'The accident *happened* at night.' },
  { id: 'prepwhich', area: 'rel', n: '전치사+관계대명사', rule: '뒤 문장에서 전치사가 필요하면 in which, to which처럼 관계대명사 앞에 붙여요. 전치사 뒤에는 that을 쓰지 않아요.', bad: 'the chair on *that* she sat', good: 'the chair *on which* she sat' },
  { id: 'causative', area: 'verb', n: '목적어 뒤의 동사 모양', rule: 'make, let, have 뒤에서는 목적어 다음에 동사원형, 목적어가 당하면 과거분사를 써요. allow, ask, encourage는 to부정사예요.', bad: 'The song made me *to cry*.', good: 'The song made me *cry*.' },
  { id: 'conjprep', area: 'str', n: '접속사와 전치사', rule: 'because, although, while 뒤에는 주어와 동사가, because of, despite, during 뒤에는 명사가 와요.', bad: '*Despite* it was cold, we went out.', good: '*Although* it was cold, we went out.' },
  { id: 'appos', area: 'rel', n: '내용을 설명하는 that', rule: 'fact, idea, news, belief 뒤에 빠진 것 없는 문장이 오면 그 내용을 설명하는 that이에요.', bad: 'the fact *which* he is honest', good: 'the fact *that* he is honest' },
  { id: 'dummy', area: 'agr', n: '헷갈리는 주어의 수', rule: '동명사, to부정사, 절이 주어면 단수로 봐요. There is/are는 뒤에 나오는 명사에 맞춰요.', bad: 'Learning songs *are* fun.', good: 'Learning songs *is* fun.' },
  { id: 'nonres', area: 'rel', n: '쉼표 뒤의 관계사', rule: '쉼표 뒤에서 덧붙여 설명할 때는 that을 쓰지 않아요. 접속사 없이 두 문장을 이으려면 them이 아니라 whom, which가 필요해요.', bad: 'I have two brothers, both of *them* are tall.', good: 'I have two brothers, both of *whom* are tall.' },
  { id: 'toinf', area: 'verb', n: 'to부정사의 여러 쓰임', rule: 'It is ~ to, enough to, too ~ to, find it ~ to처럼 짝을 이루는 표현을 덩어리로 익혀요.', bad: 'It is easy *learn* this step.', good: 'It is easy *to learn* this step.' },
  { id: 'emotion', area: 'verb', n: '감정을 나타내는 분사', rule: '감정을 주는 쪽은 -ing, 느끼는 쪽은 과거분사를 써요.', bad: 'The fans were *exciting*.', good: 'The show was *exciting*. The fans were *excited*.' },
  { id: 'inversion', area: 'str', n: '도치', rule: 'Never, Not only, Hardly 같은 부정어가 앞에 나오면 의문문처럼 조동사가 주어 앞으로 가요.', bad: 'Never *I have seen* such a show.', good: 'Never *have I seen* such a show.' },
  { id: 'compound', area: 'rel', n: 'whoever, whatever, however', rule: '"누구든, 무엇이든"은 whoever, whatever이고, 형용사나 부사를 꾸며 "아무리 ~해도"면 however예요.', bad: '*Whatever* hard it is, I will try.', good: '*However* hard it is, I will try.' },
  { id: 'if2', area: 'mood', n: '가정법 과거', rule: '지금 사실이 아닌 일을 상상할 때 If + 과거형, 주어 + would + 동사원형을 써요. be동사는 were를 써요.', bad: 'If I *am* you, I would go.', good: 'If I *were* you, I *would go*.' },
  { id: 'pronoun', area: 'etc', n: '대명사의 수', rule: '가리키는 명사가 단수면 it, that, 복수면 they, those를 써요. 무엇을 가리키는지 먼저 찾아요.', bad: 'The songs are good because *it* is short.', good: 'The songs are good because *they* are short.' },
  { id: 'modalpp', area: 'mood', n: '조동사 + have p.p.', rule: '지난 일을 추측하거나 후회할 때 must, should, may 뒤에 have + 과거분사를 써요.', bad: 'I should *practice* more yesterday.', good: 'I should *have practiced* more yesterday.' },
  { id: 'emphasis', area: 'str', n: '강조 구문', rule: 'It is와 that 사이에 강조할 말을 넣어요. 동사를 강조할 때는 do, does, did + 동사원형이에요.', bad: 'It was you *what* I needed.', good: 'It was you *that* I needed.' },
  { id: 'comparison', area: 'etc', n: '비교', rule: '비교급은 much, far로 강조해요. as와 as 사이에는 원래 형태가 와요.', bad: 'It is *very* better.', good: 'It is *much* better.' },
];
// pick, blank: q의 ___ 자리에 opts 중 a번째가 들어간다. error: {번호|표현}, a는 틀린 번호, fix는 고친 말. order: a는 바른 순서로 적은 조각
const FIRST = [
  { id: 'finite1', p: 'finite', t: 'error', q: 'The small notebooks {1|that} the singer carried on every tour {2|containing} the first drafts of songs {3|which} later became famous, and fans still {4|ask} {5|to see} them.', a: 2, fix: 'contained', ko: '그 가수가 투어마다 가지고 다닌 작은 공책들에는 나중에 유명해진 노래들의 초안이 담겨 있었고, 팬들은 아직도 그것을 보여 달라고 한다.', why: '주어는 The small notebooks이고 that ~ tour는 꾸미는 말이에요. 문장에 진짜 동사가 없으니 contained가 와야 해요.' },
  { id: 'finite2', p: 'finite', t: 'pick', q: 'The energy produced by thousands of fans singing together ___ even a tired performer feel stronger.', opts: ['making', 'makes'], a: 1, ko: '함께 노래하는 수천 명의 팬이 만들어 내는 에너지는 지친 공연자조차 더 힘이 나게 한다.', why: 'produced ~ together는 The energy를 꾸며요. 동사가 따로 없으니 makes가 문장의 동사예요.' },
  { id: 'whatthat1', p: 'whatthat', t: 'pick', q: '___ the trainer said after the rehearsal changed the way I practice.', opts: ['What', 'That'], a: 0, ko: '리허설이 끝난 뒤 트레이너가 한 말이 내가 연습하는 방식을 바꾸었다.', why: 'said의 목적어가 빠져 있어요. "~한 것"이라는 뜻의 What이 필요해요.' },
  { id: 'whatthat2', p: 'whatthat', t: 'error', q: 'Many trainees believe {1|that} talent decides everything, but {2|that} really {3|matters} is how {4|patiently} they {5|deal} with failure.', a: 2, fix: 'what', ko: '많은 연습생이 재능이 모든 것을 결정한다고 믿지만, 정말로 중요한 것은 실패를 얼마나 끈기 있게 다루느냐이다.', why: 'really matters 앞에 주어가 빠져 있으니 what이 맞아요. ①의 that 뒤에는 완전한 문장이 와서 옳아요.' },
  { id: 'longsubj1', p: 'longsubj', t: 'pick', q: 'The number of students who want to study abroad ___ increased over the last ten years.', opts: ['has', 'have'], a: 0, ko: '유학을 가고 싶어 하는 학생의 수는 지난 10년 동안 늘었다.', why: '핵심 명사는 students가 아니라 The number(수)예요. 단수라서 has를 써요.' },
  { id: 'longsubj2', p: 'longsubj', t: 'error', q: 'The posters {1|hanging} on the wall of the practice room {2|reminds} the members {3|of} the days {4|when} they {5|had} no fans at all.', a: 2, fix: 'remind', ko: '연습실 벽에 걸린 포스터들은 멤버들에게 팬이 한 명도 없던 시절을 떠올리게 한다.', why: '주어는 room이 아니라 The posters예요. 복수라서 remind가 맞아요.' },
  { id: 'gerund1', p: 'gerund', t: 'blank', q: '___ your own recordings carefully helps you notice small mistakes in pronunciation.', opts: ['Listen to', 'Listening to', 'Listened to', 'To be listened to'], a: 1, ko: '자신의 녹음을 주의 깊게 듣는 것은 발음의 작은 실수를 알아차리는 데 도움이 된다.', why: '문장의 동사는 helps예요. 그 앞은 주어 자리라서 동명사 Listening to가 와야 해요.' },
  { id: 'gerund2', p: 'gerund', t: 'error', q: '{1|Practice} the same step slowly {2|is} often more effective than {3|repeating} it at full speed, {4|because} the body needs time {5|to remember} each movement.', a: 1, fix: 'Practicing', ko: '같은 동작을 천천히 연습하는 것이 최고 속도로 되풀이하는 것보다 더 효과적일 때가 많은데, 몸이 각 동작을 기억할 시간이 필요하기 때문이다.', why: '명령문처럼 보이지만 뒤에 동사 is가 있어요. the same step을 목적어로 받으면서 주어가 되려면 Practicing이어야 해요.' },
  { id: 'relwhere1', p: 'relwhere', t: 'blank', q: 'The studio ___ the group recorded its first album is now a small museum.', opts: ['which', 'where', 'what', 'whose'], a: 1, ko: '그 그룹이 첫 앨범을 녹음한 스튜디오는 지금 작은 박물관이다.', why: 'the group recorded its first album은 빠진 것이 없는 완전한 문장이에요. 그래서 where를 써요.' },
  { id: 'relwhere2', p: 'relwhere', t: 'pick', q: 'The stage ___ they first performed was no bigger than a classroom.', opts: ['which', 'on which'], a: 1, ko: '그들이 처음 공연한 무대는 교실보다 크지 않았다.', why: 'they first performed on the stage에서 온 말이에요. 뒤가 완전하니 전치사까지 있는 on which가 맞아요.' },
  { id: 'passive1', p: 'passive', t: 'blank', q: "The winner's name will ___ at the end of the show.", opts: ['announce', 'announced', 'be announced', 'be announcing'], a: 2, ko: '우승자의 이름은 방송이 끝날 때 발표될 것이다.', why: '이름은 발표하는 것이 아니라 발표되는 것이라서 수동태예요. will 뒤에는 be announced가 와요.' },
  { id: 'passive2', p: 'passive', t: 'order', a: ['The concert', 'was', 'being', 'broadcast', 'live around the world.'], ko: '그 콘서트는 전 세계에 생중계되고 있었다.', why: '"~되고 있었다"는 진행형과 수동태를 합친 was being + 과거분사예요. broadcast는 과거분사도 모양이 같아요.' },
  { id: 'participle1', p: 'participle', t: 'pick', q: '___ by cameras, the young actor tried to stay calm.', opts: ['Surrounding', 'Surrounded'], a: 1, ko: '카메라에 둘러싸인 채, 그 젊은 배우는 침착하려고 애썼다.', why: '배우는 카메라에 둘러싸인 쪽이에요. 당하는 관계라서 과거분사 Surrounded를 써요.' },
  { id: 'participle2', p: 'participle', t: 'blank', q: 'The dancers finished the song in perfect order, ___ the audience to stand up and cheer.', opts: ['causing', 'caused', 'causes', 'to be caused'], a: 0, ko: '댄서들은 완벽하게 호흡을 맞춰 노래를 마쳤고, 그 결과 관객들은 일어나 환호했다.', why: '이미 동사 finished가 있고 접속사가 없어요. 앞 내용이 그런 결과를 일으킨 것이라 능동인 causing이 맞아요.' },
  { id: 'whose1', p: 'whose', t: 'blank', q: 'He wrote a song about a boy ___ dream was to become a pilot.', opts: ['who', 'whose', 'whom', 'which'], a: 1, ko: '그는 조종사가 되는 것이 꿈이었던 한 소년에 관한 노래를 썼다.', why: '"그 소년의 꿈"이라는 뜻이고 바로 뒤에 관사 없는 명사 dream이 와서 whose예요.' },
  { id: 'whose2', p: 'whose', t: 'error', q: 'The company hired a designer {1|who} ideas {2|had won} several awards, and she {3|quickly} changed {4|the way} the team {5|worked}.', a: 1, fix: 'whose', ko: '그 회사는 아이디어로 여러 상을 받은 디자이너를 고용했고, 그 디자이너는 팀이 일하는 방식을 빠르게 바꾸었다.', why: '"그 디자이너의 아이디어"라는 뜻이 되어야 하므로 ideas 앞에는 소유격 whose가 와요.' },
  { id: 'parallel1', p: 'parallel', t: 'blank', q: 'The program teaches trainees to manage their time, ___ feedback, and to take care of their health.', opts: ['accepting', 'accepted', 'to accept', 'accepts'], a: 2, ko: '그 프로그램은 연습생들에게 시간을 관리하고, 피드백을 받아들이고, 건강을 돌보는 법을 가르친다.', why: 'to manage, to accept, to take care가 나란히 이어져요. 앞뒤가 모두 to부정사라서 형태를 맞춰요.' },
  { id: 'parallel2', p: 'parallel', t: 'error', q: 'A good leader {1|listens} to every member, {2|points} out problems {3|politely}, and {4|helping} the team {5|find} a solution.', a: 4, fix: 'helps', ko: '좋은 리더는 모든 멤버의 말을 듣고, 문제를 정중하게 짚어 주며, 팀이 해결책을 찾도록 돕는다.', why: 'listens, points, helps가 and로 이어지는 병렬 구조예요. help 뒤의 find는 동사원형이 올 수 있어서 옳아요.' },
  { id: 'partof1', p: 'partof', t: 'blank', q: 'One of the songs on their new album ___ written by the youngest member.', opts: ['were', 'was', 'are', 'have been'], a: 1, ko: '그들의 새 앨범에 실린 노래 중 하나는 막내 멤버가 썼다.', why: '주어는 songs가 아니라 One이에요. 단수라서 was를 써요.' },
  { id: 'partof2', p: 'partof', t: 'pick', q: 'Two thirds of the tickets ___ sold within five minutes.', opts: ['was', 'were'], a: 1, ko: '표의 3분의 2가 5분 만에 팔렸다.', why: '분수 표현은 of 뒤의 명사에 맞춰요. the tickets가 복수라서 were예요.' },
  { id: 'perfect1', p: 'perfect', t: 'pick', q: 'The band ___ its first single in 2019.', opts: ['has released', 'released'], a: 1, ko: '그 밴드는 2019년에 첫 싱글을 냈다.', why: 'in 2019는 이미 끝난 과거의 시점이에요. 현재완료와 함께 쓸 수 없어서 과거형 released가 맞아요.' },
  { id: 'perfect2', p: 'perfect', t: 'blank', q: 'She ___ here since she joined the company three years ago.', opts: ['works', 'worked', 'has worked', 'had worked'], a: 2, ko: '그 사람은 3년 전 회사에 들어온 뒤로 지금까지 이곳에서 일해 왔다.', why: 'since는 "그때부터 지금까지"라는 뜻이에요. 지금도 이어지는 일이라 현재완료를 써요.' },
  { id: 'reflexive1', p: 'reflexive', t: 'pick', q: 'With no one to help him, the boy taught ___ to play the guitar.', opts: ['him', 'himself'], a: 1, ko: '도와줄 사람이 없어서, 그 소년은 혼자 힘으로 기타를 익혔다.', why: '가르친 사람과 배운 사람이 모두 the boy예요. 주어와 목적어가 같으니 himself를 써요.' },
  { id: 'reflexive2', p: 'reflexive', t: 'error', q: 'Some performers {1|express} {2|them} through dance, {3|while} others {4|prefer} {5|to write} songs.', a: 2, fix: 'themselves', ko: '어떤 공연자들은 춤으로 자신을 표현하는 반면, 어떤 이들은 노래를 쓰는 것을 더 좋아한다.', why: '표현하는 사람과 표현되는 대상이 모두 Some performers라서 themselves가 맞아요.' },
  { id: 'if31', p: 'if3', t: 'pick', q: 'If I had known about the audition, I ___ for it.', opts: ['would apply', 'would have applied'], a: 1, ko: '내가 그 오디션에 대해 알았더라면, 지원했을 것이다.', why: 'If절이 had known이고 과거에 하지 못한 일을 말해요. 그래서 would have applied가 짝이 돼요.' },
  { id: 'if32', p: 'if3', t: 'order', a: ['Had', 'it', 'not been', 'for your help,', 'we would have failed.'], ko: '네 도움이 없었더라면, 우리는 실패했을 것이다.', why: 'If it had not been for ~에서 If를 빼면 Had가 맨 앞으로 나와요. "~이 없었더라면"이라는 뜻이에요.' },
  { id: 'should1', p: 'should', t: 'blank', q: 'The doctor recommended that she ___ for at least a week.', opts: ['rests', 'resting', 'to rest', 'rest'], a: 3, ko: '의사는 그 사람에게 적어도 일주일은 쉬어야 한다고 권했다.', why: 'recommend 뒤에서 "~해야 한다"는 내용이라 should가 생략된 동사원형 rest를 써요.' },
  { id: 'should2', p: 'should', t: 'error', q: 'The manager insisted that every member {1|is} on time, {2|arguing} that {3|being} late {4|shows} a lack of respect {5|for} others.', a: 1, fix: 'be', ko: '매니저는 지각이 다른 사람에 대한 존중이 부족함을 보여 준다고 말하며, 모든 멤버가 시간을 지켜야 한다고 요구했다.', why: 'insist가 "~해야 한다고 요구하다"라는 뜻이에요. (should) be가 되어야 해요.' },
  { id: 'adjadv1', p: 'adjadv', t: 'pick', q: 'The new arrangement sounds ___ even without drums.', opts: ['beautiful', 'beautifully'], a: 0, ko: '새 편곡은 드럼이 없어도 아름답게 들린다.', why: 'sound가 "~하게 들리다"라는 뜻이면 뒤에 형용사가 와요. 우리말로는 "아름답게"라서 헷갈리기 쉬워요.' },
  { id: 'adjadv2', p: 'adjadv', t: 'blank', q: 'The judges looked ___ at each contestant before giving a score.', opts: ['careful', 'carefully', 'care', 'careless'], a: 1, ko: '심사위원들은 점수를 주기 전에 참가자 한 명 한 명을 주의 깊게 보았다.', why: 'look at은 "~을 보다"라는 동작이에요. 보는 동작을 꾸미므로 부사 carefully를 써요.' },
];
// 문제 파일(q-*.js)의 한 줄을 문제로 바꾼다
function parse(line, p, n) {
  const [en, ko, why] = line.split(' | ').map(s => s.trim()), base = { id: `${p}_${n}`, p, ko, why };
  if (en.includes('{')) { let i = 0, a = 0, fix = ''; const q = en.replace(/\{([^}]*)\}/g, (_, w) => { i++; const [bad, good] = w.split('>'); if (good) { a = i; fix = good; } return `{${i}|${bad}}`; }); return { ...base, t: 'error', q, a, fix }; }
  if (en.includes(' / ') && !en.includes('[')) return { ...base, t: 'order', a: en.split(' / ') };
  const m = en.match(/\[([^\]]*)\]/), o = m[1].split('/'); return { ...base, t: o.length === 2 ? 'pick' : 'blank', q: en.replace(m[0], '___'), a: o.findIndex(x => x.endsWith('*')), opts: o.map(x => x.replace(/\*$/, '')) };
}
export const QS = [...FIRST]; for (const text of [verb, rel, rest]) { let p = '', n = 0; for (const l of text.split(/\r?\n/)) { if (l.startsWith('# ')) { p = l.slice(2).trim(); n = 0; } else if (l.trim()) QS.push(parse(l, p, ++n)); } }export const POINT = Object.fromEntries(POINTS.map(p => [p.id, p])), Q = Object.fromEntries(QS.map(q => [q.id, q]));
// 바르게 고친 전체 문장
export const fullText = q => q.t === 'order' ? q.a.join(' ') : q.t === 'error' ? q.q.replace(/\{(\d)\|([^}]*)\}/g, (_, n, w) => +n === q.a ? q.fix : w) : q.q.replace('___', q.opts[q.a]);
