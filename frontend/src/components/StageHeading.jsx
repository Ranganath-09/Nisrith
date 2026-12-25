const stageDetails = {
  pathana: {
    numeral: "01",
    sanskrit: "Pathana",
    title: "Bring a chapter in.",
    description: "Choose a passage worth sitting with. Mark the lines that ask for a second look.",
  },
  shravana: {
    numeral: "02",
    sanskrit: "Shravana",
    title: "Let the ideas land.",
    description: "Hear a concise spoken brief, shaped around the chapter and the lines you flagged.",
  },
  lekhana: {
    numeral: "03",
    sanskrit: "Lekhana",
    title: "Write what remains.",
    description: "Close the book in your mind and gather the ideas you can bring back on your own.",
  },
  manana: {
    numeral: "04",
    sanskrit: "Manana",
    title: "Stay with a question.",
    description: "Make room to turn an idea over, connect it, and see what changes.",
  },
  pravachana: {
    numeral: "05",
    sanskrit: "Pravachana",
    title: "Give understanding a voice.",
    description: "The last step is to explain what you have learned in your own words.",
  },
};

export default function StageHeading({ stage }) {
  const details = stageDetails[stage];
  return (
    <div className="stage-heading">
      <div>
        <p className="eyebrow">{details.numeral} / {details.sanskrit}</p>
        <h1>{details.title}</h1>
      </div>
      <p className="stage-description">{details.description}</p>
    </div>
  );
}
