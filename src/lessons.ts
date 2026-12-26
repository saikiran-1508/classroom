export type Focus={title:string,idea:string,example:string,question:string,answer:string}
export type Lesson = {
  focus?:Focus
  alternatives?:[Focus,Focus]
  subject?:string
  title:string
  short:string
  symbol:string
  goal:string
  question:string
  retry:string
  followUp:string
  advice:string[]
  steps:{title:string,line:string}[]
}

export const lessons:Lesson[]=[
  {
    title:'Comparing fractions',short:'Fractions',symbol:'pie',
    goal:'Explain why one third is larger than one quarter of the same whole.',
    question:'“Why is a quarter smaller if four is bigger than three?”',
    retry:'Rahul asks, “How do I compare them?” Show equal strips and explain the pattern first.',
    followUp:'Ask about fifths and sixths',
    advice:['Invite Meera to share her reasoning.','Draw two strips of the same size on the board.','Explain why each piece shrinks after showing the strips.','Try fifths and sixths again. Ask for the reason.'],
    steps:[
      {title:'Ask Meera for her prediction',line:'Meera replies, “I think a quarter is bigger because four is bigger.”'},
      {title:'Compare two equal strips',line:'You draw thirds and quarters on two strips of the same length.'},
      {title:'Explain why the pieces shrink',line:'You explain that more equal pieces of the same whole make each share smaller.'},
      {title:'Try fifths and sixths',line:'Rahul replies, “One fifth is bigger. Each of the five pieces gets more of the same bar.”'}
    ]
  },
  {
    title:'Day and night',short:'Day and night',symbol:'sun',
    goal:'Use a model of Earth to explain how rotation causes day and night.',
    question:'“Does the Sun go around Earth once a day?”',
    retry:'Rahul asks, “What is moving?” Show the light and shadow on Earth and explain its rotation.',
    followUp:'Ask what happens after half a turn',
    advice:['Find out what Meera thinks is moving.','Show the sunlit and dark halves of Earth.','Explain how Earth’s spin moves a place into shadow.','Ask what happens after half a turn.'],
    steps:[
      {title:'Ask Meera about sunset',line:'Meera replies, “I think the Sun moves around Earth every evening.”'},
      {title:'Show the sunlit half of Earth',line:'You point out the day side and the night side on the board.'},
      {title:'Explain how Earth spins',line:'As Earth rotates, our town moves out of sunlight. From here, the Sun appears to set.'},
      {title:'Ask about half a turn',line:'Rahul replies, “If it was noon here, half a turn puts us on the dark side. It’s midnight!”'}
    ]
  },
  {
    title:'The water cycle',short:'Water cycle',symbol:'rain',
    goal:'Trace how water travels from a lake into the air and back to the ground.',
    question:'“Where does a puddle go when the sun dries it up?”',
    retry:'Rahul asks, “Where did the water go?” Trace evaporation and condensation before asking about rain.',
    followUp:'Ask how water returns as rain',
    advice:['Ask Meera what happens to a puddle.','Show how water enters the air as vapor.','Explain how cooling forms droplets.','Ask how water gets back to the lake.'],
    steps:[
      {title:'Ask Meera about a puddle',line:'Meera replies, “Maybe the water just disappears when the sun comes out.”'},
      {title:'Trace evaporation from a lake',line:'You show how some liquid water becomes invisible water vapor and enters the air.'},
      {title:'Explain how clouds form',line:'When moist air cools enough, vapor condenses into tiny droplets that form clouds.'},
      {title:'Ask how water returns',line:'Rahul replies, “Droplets grow and fall as rain. Water on the ground can flow into the lake.”'}
    ]
  }
]
