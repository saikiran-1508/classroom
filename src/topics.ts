import {lessons,type Focus,type Lesson} from './lessons.ts'

// Small offline packs keep common topics specific without a network connection.
export type Subject='Math'|'Science'|'Computing'|'Communication'|'Custom'
type Outline=[string,Subject,string,RegExp,[string,string,string][]]
const packs:Outline[]=[
  ['Photosynthesis','Science','leaf',/photosynth|plant biolog/i,[
    ['Light and chlorophyll','Chlorophyll absorbs light energy that helps the plant make sugars.','Compare a leaf in sunlight with one kept in the dark.'],
    ['Water and carbon dioxide','Plants use water and carbon dioxide to build sugars.','Roots take up water and tiny pores in leaves let carbon dioxide in.'],
    ['Oxygen release','Splitting water during photosynthesis releases oxygen.','In light, an underwater plant can give off tiny bubbles of oxygen.'],
    ['Food storage','Plants can join sugar molecules together to store energy as starch.','A potato tuber stores starch that can fuel new growth.']]],
  ['Machine learning','Computing','chip',/machine learning|artificial intelligence|^ai$|deep learning/i,[
    ['Learning from examples','A model learns patterns by adjusting its parameters using training examples.','A spam filter learns from messages marked as spam or safe.'],
    ['Supervised learning','Supervised learning uses examples paired with target answers.','Label photos as cats or dogs to train an image classifier.'],
    ['Training and testing','Testing on unseen examples helps estimate how well a model generalizes.','Keep some photos out of training and score them at the end.'],
    ['Overfitting','An overfit model learns quirks of the training set that fail on new data.','A classifier might learn the background color instead of the animal.']]],
  ['Programming','Computing','code',/python|javascript|coding|programming|^java$|^c\+\+$/i,[
    ['Variables and values','A variable gives a name to a value that a program uses.','Store the current score in a variable called score.'],
    ['Conditions','A condition lets code choose an action based on whether a test is true.','Show a win screen when the score reaches ten.'],
    ['Loops','Loops repeat a set of instructions.','Read each name on a class list to mark attendance.'],
    ['Functions','A function groups a task under a name and can take inputs and return a result.','A function can take a price and a quantity and return their product.']]],
  ['Data structures','Computing','stack',/data structure|algorithms?|\bdsa\b/i,[
    ['Arrays and indexing','An array organizes values by their positions.','Retrieve the third score from a row of ten scores.'],
    ['Stacks','The last item pushed onto a stack is the first one popped.','The last plate placed on a stack is the easiest to remove.'],
    ['Queues','A standard queue removes items in the order they entered.','The first person in line gets the first ticket.'],
    ['Binary search','Binary search halves the search range in an ordered collection at each step.','Compare the middle page number to the page you need.']]],
  ['Physics','Science','atom',/newton|motion|physics|force|gravity/i,[
    ['Inertia','An object keeps its velocity unless a net force acts on it.','A rolling ball slows down when friction acts on it.'],
    ['Force and acceleration','For a fixed mass, doubling the net force doubles the acceleration.','An empty cart accelerates more easily than a loaded one under the same push.'],
    ['Action and reaction','Two interacting objects exert equal and opposite forces on each other.','A swimmer pushes water back and the water pushes the swimmer forward.'],
    ['Gravity and falling','Gravity accelerates objects toward Earth.','In a vacuum, a feather and a coin dropped together fall at the same rate.']]],
  ['Solar system','Science','planet',/solar system|space|astronomy|planet/i,[
    ['Planetary orbits','Gravity curves a planet’s path around the Sun.','Earth takes about one year to travel around the Sun.'],
    ['Rocky planets','The four innermost planets have solid rocky surfaces.','Mars has rocky ground, valleys and volcanoes.'],
    ['Moons','A natural satellite orbits another body in space.','Our Moon orbits Earth while Earth travels around the Sun.'],
    ['Rotation and revolution','Rotation is spinning on an axis and revolution is traveling around another body.','Earth spins once a day and orbits the Sun once a year.']]],
  ['Algebra','Math','math',/algebra|mathematics|^maths?$|equation/i,[
    ['Unknown values','A letter can stand for an unknown number.','If x + 3 = 8, then x is 5.'],
    ['Balancing equations','Doing the same addition or subtraction on both sides preserves equality.','Subtract 3 from both sides of x + 3 = 8.'],
    ['Like terms','Terms with identical variable factors can be combined by adding coefficients.','Two bags and three more identical bags make five bags, so 2x + 3x = 5x.'],
    ['Checking a solution','Replace the variable with your answer and compare the two sides.','Putting 5 into 2x = 10 gives 10 = 10.']]],
  ['Computer networks','Computing','network',/network|internet|\btcp\b/i,[
    ['Packets','Network protocols divide messages into smaller units for transmission.','A large image can travel as many packets.'],
    ['IP addresses','An IP address identifies a network interface for routing traffic.','A router uses the destination IP to decide where to forward a packet.'],
    ['Domain names','DNS can translate a website name into an IP address.','A browser looks up a site name before connecting to its server.'],
    ['Reliable delivery','TCP uses acknowledgements and retransmission to recover missing data.','A sender can send missing bytes again after a timeout.']]],
  ['Public speaking','Communication','mic',/public speaking|presentation|communication|stage fright/i,[
    ['Opening a talk','A concrete opening question gives the audience a reason to listen.','Start a talk on waste by asking how much food the class threw away yesterday.'],
    ['Pacing and pauses','A short pause after a key point gives listeners time to process it.','Say the main result, pause for one breath, then explain what caused it.'],
    ['Using an analogy','An analogy explains an unfamiliar idea by comparing it to something familiar.','Compare a computer’s working memory to a desk where you spread out the papers you need now.'],
    ['Closing a talk','A strong closing links the main idea to an action the audience can take.','End a talk on water conservation by inviting everyone to check one tap for leaks tonight.']]],
  ['Storytelling','Communication','book',/storytelling|creative writing|story writing/i,[
    ['Character goals','A character’s goal explains why the events in a story matter to them.','A young musician wants to play one song for her grandfather before he leaves.'],
    ['Setting a scene','Specific sensory details help the reader picture where a story happens.','The smell of wet grass filled the empty stadium as the floodlights flickered on.'],
    ['Building tension','An obstacle creates tension when it makes an important goal harder to reach.','The last bus pulls away just as the runner reaches the stop.'],
    ['Resolving a story','A resolution shows the outcome of the central conflict.','After a season of arguing, the teammates finally pass to each other and score.']]]
]

export function localTopics(subject:string):Focus[]{
  const pack=packs.find(([,,,match])=>match.test(subject))
  if(pack)return pack[4].map(([title,idea,example])=>({title,idea,example,question:'How would you explain '+title.toLowerCase()+' in your own words?',answer:idea}))
  const questions=['What does '+subject+' mean in everyday language?','Where could we encounter '+subject+' in real life?',
    'What are the key steps or parts of '+subject+'?','What could someone misunderstand about '+subject+'?']
  return ['Core idea','Real-world applications','How it works','Common misconceptions'].map((title,i)=>
    ({title,question:questions[i],idea:'',example:'',answer:''}))
}

export type TopicEntry={id:string,category:Subject,group:string,label:string,icon:string,lesson:Lesson}
export function topicLibrary():TopicEntry[]{
  const list:TopicEntry[]=lessons.map(lesson=>({id:lesson.symbol,category:lesson.symbol==='pie'?'Math':'Science',
    label:lesson.title,group:'Featured',icon:lesson.symbol,lesson}))
  for(const [subject,category,icon] of packs){
    const choices=localTopics(subject)
    choices.forEach((focus,i)=>{
      const lesson=makeLesson(subject,focus)
      lesson.alternatives=[choices[(i+1)%choices.length],choices[(i+2)%choices.length]]
      list.push({id:subject.toLowerCase().replaceAll(' ','-')+'-'+i,category,icon,group:subject,label:focus.title,lesson})
    })
  }
  return list
}

export function makeLesson(subject:string,focus:Focus):Lesson{
  const {title,idea,question,example,answer}=focus
  const name=subject+' · '+title
  return {
    subject,focus,title:name,short:title.length>16?title.slice(0,15)+'…':title,symbol:'book',
    goal:'Explain '+title+' in the context of '+subject+'.',question,
    retry:'Show one example and explain how it connects to the key idea. Then check again.',
    followUp:'Ask Rahul to explain it back',
    advice:['Ask Meera what she thinks about '+title+'.','Use one concrete example.','Connect your example to the main idea.','Ask a student to explain it back without reading the board.'],
    steps:[
      {title:'Ask for a first impression',line:'Meera asks, “'+question+'”'},
      {title:'Show an example',line:example||'Show a familiar example of '+subject+' and name the details that matter.'},
      {title:'Explain the key idea',line:idea||'Explain '+title+' in plain language and connect it to your example.'},
      {title:'Check understanding',line:'Rahul says, “'+(answer||'Can I try explaining it with a different example?')+'”'}
    ]
  }
}
