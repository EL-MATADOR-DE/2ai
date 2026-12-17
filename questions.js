const questions = [
  {
    question: "In which year did Christopher Columbus first reach the Americas?",
    answers: ["1453", "1492", "1519", "1607"],
    correct: 1
  },
  {
    question: "Which ancient civilization built Machu Picchu in the Andes Mountains?",
    answers: ["Maya", "Aztec", "Inca", "Olmec"],
    correct: 2
  },
  {
    question: "Who was the first Emperor of Rome, ruling from 27 BCE to 14 CE?",
    answers: ["Julius Caesar", "Augustus", "Nero", "Trajan"],
    correct: 1
  },
  {
    question: "Which charter was sealed by King John of England in 1215, limiting royal power?",
    answers: ["Treaty of Verdun", "Magna Carta", "Bill of Rights", "Edict of Nantes"],
    correct: 1
  },
  {
    question: "Which West African empire was ruled by Mansa Musa in the 14th century?",
    answers: ["Songhai Empire", "Mali Empire", "Ghana Empire", "Kingdom of Aksum"],
    correct: 1
  },
  {
    question: "In which year did the French Revolution begin with the storming of the Bastille?",
    answers: ["1776", "1789", "1799", "1815"],
    correct: 1
  },
  {
    question: "Which treaty officially ended World War I between Germany and the Allied Powers in 1919?",
    answers: ["Treaty of Tordesillas", "Treaty of Westphalia", "Treaty of Versailles", "Treaty of Ghent"],
    correct: 2
  },
  {
    question: "Who became the first woman to win a Nobel Prize, receiving the Physics prize in 1903?",
    answers: ["Rosalind Franklin", "Marie Curie", "Ada Lovelace", "Lise Meitner"],
    correct: 1
  },
  {
    question: "The Rosetta Stone was discovered in 1799 during which leader's campaign in Egypt?",
    answers: ["Alexander the Great", "Julius Caesar", "Napoleon Bonaparte", "Horatio Nelson"],
    correct: 2
  },
  {
    question: "In which year did the Berlin Wall fall?",
    answers: ["1985", "1989", "1991", "1993"],
    correct: 1
  }
];

if (typeof globalThis !== "undefined") {
  globalThis.questions = questions;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = questions;
}
