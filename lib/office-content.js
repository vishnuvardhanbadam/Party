'use strict';
// Prompt banks for "The Holiday Office Party" — all office + Christmas + animal themed, work-appropriate.
const L = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);

exports.FEUD = L(`
Name something people do in a meeting instead of listening.
Name an app you close the instant your manager walks up.
Name the first thing that disappears when the free lunch arrives.
Name something a coworker might say right before telling you gossip.
Name an office item you would take home on your last day.
Name something you would hate to find in the office Secret Santa pool.
Name a word your boss could retire for good.
Name something that gets stuck in the office printer.
Name a Secret Santa gift nobody wants.
Name something reindeer complain about at work.
Name something people steal from the office fridge.
Name a reason to leave the holiday party early.
Name something you'd find on an elf's desk.
Name an excuse for being late to work in December.
Name something people say on a conference call.
Name something Santa's workshop always runs out of.
Name something people do at the office coffee machine.
Name something that makes a holiday party awkward.
Name an animal you would NOT want as a coworker.
Name something people regift every year.
Name something that goes wrong when wrapping presents.
Name a snack people bring to the office potluck.
Name something a penguin would wear to work.
Name something you'd hide from your boss.
Name a Christmas song that gets stuck in your head.
Name something people do while "working from home".
Name something you hang on a Christmas tree.
Name something Manager Moose says too often.
Name something too loud in an open-plan office.
Name a job a polar bear would be terrible at.
Name something you'd find in a messy desk drawer.
Name something people gossip about at the water cooler.
Name a reason Santa's sleigh might be late.
Name something people forget to mute on a call.
Name something you'd find in a gross office kitchen sink.
Name something an elf would ask for in a holiday bonus.
Name a terrible office decoration.
Name something people pretend to understand in meetings.
Name something you'd bring to a white elephant gift swap.
Name a place an elf might hide from the boss.
`);

exports.LIKELY = L(`
reply-all to the whole company
recognize a coworker from their typing sound alone
send “hey” and disappear for three hours
turn a five-minute handoff into a podcast
accidentally like a coworker’s vacation photo from six years ago
know who’s dating before the couple does
get a better offer halfway through their own farewell party
start a group chat for the people who hate group chats
fall asleep during a meeting
microwave fish in the break room
get stuck in the chimney
eat all the cookies left out for Santa
use an entire roll of tape on one present
sing carols way too loudly
unmute at the worst possible moment
hit snooze twelve times on a Monday
get lost on the way to the workshop
wear an ugly sweater all year round
bring a casserole nobody asked for
drink all of the eggnog
start a snowball fight in the office
forget their Secret Santa gift
take credit for someone else's idea
write "per my last email" and mean it
show up to a video call in pajama pants
become CEO of the North Pole
spill coffee on their keyboard
email the boss something meant for a friend
regift a regift
hog the karaoke microphone
fall asleep on the sleigh
build the tallest gingerbread house
put up Christmas lights in October
steal the last donut
talk through an entire holiday movie
join a call from inside a snowbank
get Rudolph's job
cry at a Christmas commercial
disappear from the party without saying goodbye
turn the office into a winter wonderland
schedule a meeting that could have been an email
`);

// [question, correct, wrong1, wrong2, wrong3] — options are shuffled at runtime
exports.QUIZ = [
  ['A meeting lasts 45 minutes with eight people. How many work hours did it cost?', '6', '4.5', '7.5', '8'],
  ['Six coworkers each toast every other coworker once. How many clinks?', '15', '12', '30', '36'],
  ['Everyone brings one gift. Half the 16 gifts get stolen twice. How many steals?', '16', '8', '24', '32'],
  ['The office pizza has 24 slices. Seven people have three each. How many are left?', '3', '1', '4', '7'],
  ['A meeting moves forward one full week. Which part of the date stays the same?', 'Day of the week', 'Day of the month', 'Week number', 'All three'],
  ['What does "EOD" stand for in an email?', 'End of day', 'Elf on duty', 'Every other Denver', 'Eggnog on desk'],
  ['What does "OOO" mean in an auto-reply?', 'Out of office', 'Oh, oh, oh', 'Over our ornaments', 'Open on Oct. 1'],
  ['What does "BCC" stand for?', 'Blind carbon copy', 'Bring cookies, comrades', 'Big Christmas card', 'Boss can\'t care'],
  ['What does "PTO" stand for?', 'Paid time off', 'Please take ornaments', 'Penguins taking over', 'Polar travel option'],
  ['What does "KPI" stand for?', 'Key performance indicator', 'Kringle present inventory', 'Keep penguins inside', 'Kind plus incredible'],
  ['What does "WFH" stand for?', 'Work from home', 'Wrapping for Hanukkah', 'Wishing for holidays', 'Walrus fur hat'],
  ['What does "TL;DR" mean?', "Too long; didn't read", 'Tinsel, lights; decorate right', 'Take leave; day rest', 'Tree lit; dinner ready'],
  ['What does "ASAP" stand for?', 'As soon as possible', 'All sleighs are parked', 'Always say a prayer', 'Antlers shine at p.m.'],
  ['What does "OKR" stand for?', 'Objectives and key results', 'Oh, Kringle, really', 'Our kitchen is roasting', 'Office kettle repair'],
  ['Which key combination copies text on most computers?', 'Ctrl + C', 'Ctrl + X', 'Ctrl + Z', 'Ctrl + P'],
  ['How many reindeer pull Santa\'s sleigh, not counting Rudolph?', 'Eight', 'Six', 'Nine', 'Twelve'],
  ['Which of these is NOT one of the original eight reindeer?', 'Rudolph', 'Dasher', 'Prancer', 'Vixen'],
  ['A baby reindeer is called a…', 'Calf', 'Pup', 'Kit', 'Cub'],
  ['What is a group of owls called?', 'A parliament', 'A committee', 'A board meeting', 'A wreath'],
  ['What do you call a group of penguins on land?', 'A waddle', 'A huddle of interns', 'A sleigh', 'A parade of one'],
  ['Which fact is true about reindeer?', 'Both males and females can grow antlers', 'They can fly without help', 'They only live at the South Pole', 'They are a type of horse'],
  ['Which country is credited with popularizing the Christmas tree tradition?', 'Germany', 'Brazil', 'Australia', 'Egypt'],
  ['What do you kiss someone under at Christmas?', 'Mistletoe', 'Tinsel', 'A sticky note', 'A conference table'],
  ['What color is the Grinch?', 'Green', 'Cranberry red', 'Navy blue', 'Candy-cane striped'],
  ['Who was Scrooge\'s late business partner?', 'Jacob Marley', 'Bob Cratchit', 'Tiny Tim', 'Mr. Fezziwig'],
  ['In the song, what did my true love send on the fifth day of Christmas?', 'Five golden rings', 'Five turkey legs', 'Five tangled lights', 'Five reply-alls'],
  ['Which candy is shaped like a shepherd\'s crook?', 'Candy cane', 'Gumdrop', 'Lollipop', 'Jawbreaker'],
  ['Poinsettias are native to which country?', 'Mexico', 'Finland', 'Japan', 'Canada'],
  ['In "Elf", what are the four main food groups?', 'Candy, candy canes, candy corn, and syrup', 'Cookies, cocoa, cake, and cheese', 'Pizza, pasta, pie, and punch', 'Eggnog, ham, fruitcake, and gravy'],
  ['Which animal is famous for being "busy" at work?', 'Beaver', 'Sloth', 'Walrus', 'Flamingo'],
  ['What does an elf measure productivity in?', 'Presents per hour', 'Cocoa per cup', 'Naps per day', 'Meetings per minute'],
  ['What is the Christmas Eve tradition of leaving out for Santa?', 'Milk and cookies', 'A stapler', 'A spreadsheet', 'A snowball'],
  ['What is Manager Moose\'s favorite phrase?', '"Let\'s circle back."', '"Ho ho hold on."', '"Nap time!"', '"Who ate my cookie?"'],
  ['If a snowman works in IT, what\'s his first suggestion?', '"Have you tried turning it off and on again?"', '"Have you tried more snow?"', '"Let\'s melt the problem."', '"Ask the penguins."'],
  ['Which animal does NOT hibernate through winter?', 'Reindeer', 'Hedgehog', 'Bear', 'Bat'],
  ['What is the traditional color of Santa\'s suit?', 'Red and white', 'Green and gold', 'Blue and silver', 'Purple and pink'],
  ['How many days are in the song "The Twelve Days of Christmas"?', 'Twelve', 'Ten', 'Seven', 'Twenty-five'],
];

exports.MEMO = L(`
Dear team, effective immediately, all reindeer must ____.
My out-of-office message would be more honest if it said “____.”
We reviewed the security footage. Please stop ____.
Our CEO accidentally shared a tab titled “____.”
We regret to inform you that ____ is not a billable expense.
The holiday party was going great until someone yelled “____!”
After three interviews, my only question was “____?”
I named the file FINAL_FINAL because ____.
Per HR: the North Pole cafeteria may no longer serve ____.
Reminder: this year's holiday party theme is ____.
The elves' new performance goal is to ____ by Q4.
Santa's out-of-office reply says: "I am currently ____."
Due to budget cuts, the sleigh will now be powered by ____.
Attention all penguins: please stop ____ in the break room.
The new dress code for elves is ____.
Manager Moose's New Year's resolution: ____.
Whoever keeps microwaving ____, please stop.
URGENT: the printer is jammed with ____.
The Secret Santa limit is $10, so I got my boss ____.
Our new mission statement: "We believe in ____ and cocoa."
Rudolph's LinkedIn headline: "____ | Navigation Expert".
Starting Monday, mandatory team-building will include ____.
This year's fire drill will involve ____.
The Elf of the Month award goes to whoever ____.
Please do not leave ____ in the shared fridge.
The company retreat will be held at ____.
Santa's performance review says: "Needs improvement at ____."
The office plant has been replaced by ____.
Today's all-hands is cancelled because ____.
Mrs. Claus says the secret to a happy workshop is ____.
Our new office mascot is a penguin who loves ____.
This year's holiday bonus is a gift card for ____.
IT notice: do not click emails promising ____.
Please stop bringing ____ to the holiday party.
The Grinch's résumé lists his hobbies as ____.
The sleigh's check-engine light means ____.
The North Pole intranet has banned the word "____".
Breaking news: the elves unionized to demand more ____.
The new office rule: no ____ before 9 a.m.
Gingerbread HR reminds you that ____ is not a valid reason for PTO.
`);

exports.MOOSE = {
  intro: ["Gather 'round, team! It's time for the annual Holiday Office Party!", "Let's synergize our festive spirit, folks!", 'Who wants cocoa? Mandatory fun starts NOW!'],
  feud: ['Office Feud! Survey says… let\'s see what the workshop thinks.', 'Let\'s circle back on what everyone said!'],
  likely: ["Who's Most Likely… Nominations are open. No pressure!", 'Vote for your coworkers! This will not be reviewed by HR.'],
  quiz: ['Pop quiz! Faster fingers earn more bonus points!', 'Office Quiz time. No cheating on the company laptop!'],
  memo: ['I need a memo, ASAP! Make it funny, make it clean.', 'Time to draft a Very Official Memo!'],
  vote: ['Read the memos and vote for the funniest! Not your own, Brenda!'],
  final: ['Great work, everyone! Bonuses are paid in cookies!', 'That\'s a wrap! Please clear your mugs from the break room.'],
};
