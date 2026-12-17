(function () {
  "use strict";

  const QUESTION_TIME_SECONDS = 30;

  function getQuestionsList() {
    if (typeof questions !== "undefined" && Array.isArray(questions)) {
      return questions;
    }
    if (typeof globalThis !== "undefined" && Array.isArray(globalThis.questions)) {
      return globalThis.questions;
    }
    return [];
  }

  function getSiblingText(el, direction) {
    let text = "";
    let node = direction === "prev" ? el.previousSibling : el.nextSibling;
    while (node && node.nodeType === 3) {
      text = direction === "prev" ? node.textContent + text : text + node.textContent;
      node = direction === "prev" ? node.previousSibling : node.nextSibling;
    }
    return text;
  }

  function createFormatter(el, kind) {
    if (!el) {
      return function () {
        return "";
      };
    }

    const prevText = getSiblingText(el, "prev");
    const nextText = getSiblingText(el, "next");
    const initialText = el.textContent.trim();

    if (kind === "score") {
      const hasExternalLabel = /score/i.test(prevText);
      const hasSlash = initialText.includes("/");
      const digitsOnly = /^\d+$/.test(initialText);

      return function (score, total) {
        if (hasExternalLabel) {
          return hasSlash ? `${score} / ${total}` : String(score);
        }
        if (digitsOnly) {
          return String(score);
        }
        return `Score: ${score} / ${total}`;
      };
    }

    if (kind === "timer") {
      const hasExternalLabel = /time/i.test(prevText);
      const hasTrailingUnit = /^\s*(s|sec|secs|seconds)\b/i.test(nextText);
      const digitsOnly = /^\d+$/.test(initialText);
      const secondsSuffix = /^\d+\s*s(ec|econds?)?$/i.test(initialText);

      return function (seconds) {
        if (hasExternalLabel || digitsOnly) {
          return hasTrailingUnit ? String(seconds) : `${seconds}s`;
        }
        if (secondsSuffix) {
          return `${seconds}s`;
        }
        return `Time: ${seconds}s`;
      };
    }

    // kind === "progress"
    const hasExternalLabel = /question|progress/i.test(prevText);
    const slashFormat = /^\d+\s*\/\s*\d+$/.test(initialText);

    return function (current, total) {
      if (hasExternalLabel || slashFormat) {
        return `${current} / ${total}`;
      }
      return `Question ${current} of ${total}`;
    };
  }

  function captureVisibility(el) {
    if (!el) {
      return null;
    }
    const inlineDisplay = el.style.display;
    const computedDisplay =
      typeof window !== "undefined" && typeof window.getComputedStyle === "function"
        ? window.getComputedStyle(el).display
        : inlineDisplay;

    return {
      hadHiddenAttr: el.hasAttribute("hidden"),
      hadHiddenClass: el.classList.contains("hidden"),
      hadDNoneClass: el.classList.contains("d-none"),
      inlineDisplay,
      wasInitiallyHidden:
        el.hidden ||
        el.classList.contains("hidden") ||
        el.classList.contains("d-none") ||
        computedDisplay === "none"
    };
  }

  function setElementVisible(el, visible, savedState) {
    if (!el) {
      return;
    }
    if (visible) {
      el.hidden = false;
      el.classList.remove("hidden", "d-none");
      if (savedState && savedState.inlineDisplay === "none") {
        el.style.display = "";
      } else if (savedState) {
        el.style.display = savedState.inlineDisplay;
      }
      if (
        typeof window !== "undefined" &&
        typeof window.getComputedStyle === "function" &&
        window.getComputedStyle(el).display === "none"
      ) {
        el.style.display = "inline-block";
      }
      return;
    }

    el.hidden = true;
    if (savedState) {
      if (savedState.hadHiddenClass) {
        el.classList.add("hidden");
      }
      if (savedState.hadDNoneClass) {
        el.classList.add("d-none");
      }
      if (savedState.inlineDisplay === "none") {
        el.style.display = "none";
      }
    }
  }

  function applyAnswerVisualState(button, state) {
    const canInspectStyle =
      typeof window !== "undefined" && typeof window.getComputedStyle === "function";

    let baseBg = "";
    let baseBorder = "";
    let baseColor = "";
    if (canInspectStyle) {
      const baseCs = window.getComputedStyle(button);
      baseBg = baseCs.backgroundColor;
      baseBorder = baseCs.borderColor;
      baseColor = baseCs.color;
    }

    button.dataset.state = state;
    if (state === "correct") {
      button.classList.add("correct");
    } else {
      button.classList.add("incorrect", "wrong");
    }

    if (!canInspectStyle) {
      return;
    }

    const afterCs = window.getComputedStyle(button);
    const cssStyled =
      afterCs.backgroundColor !== baseBg ||
      afterCs.borderColor !== baseBorder ||
      afterCs.color !== baseColor;

    if (!cssStyled) {
      if (state === "correct") {
        button.style.backgroundColor = "#dcfce7";
        button.style.borderColor = "#16a34a";
        button.style.color = "#14532d";
      } else {
        button.style.backgroundColor = "#fee2e2";
        button.style.borderColor = "#dc2626";
        button.style.color = "#7f1d1d";
      }
    }
  }

  function initQuiz() {
    const questionEl = document.getElementById("question");
    const answersEl = document.getElementById("answers");
    const scoreEl = document.getElementById("score");
    const timerEl = document.getElementById("timer");
    const progressEl = document.getElementById("progress");
    const nextEl = document.getElementById("next");
    const restartEl = document.getElementById("restart");

    if (!questionEl || !answersEl) {
      return;
    }

    const quizQuestions = getQuestionsList();
    if (quizQuestions.length === 0) {
      questionEl.textContent = "No questions available.";
      return;
    }

    const formatScore = createFormatter(scoreEl, "score");
    const formatTimer = createFormatter(timerEl, "timer");

    const nextVisibility = captureVisibility(nextEl);
    const restartVisibility = captureVisibility(restartEl);
    const initialNextText = nextEl ? nextEl.textContent : "Next";

    let currentIndex = 0;
    let score = 0;
    let timeLeft = QUESTION_TIME_SECONDS;
    let timerId = null;
    let isAnswered = false;
    let answerButtons = [];

    function stopTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function updateScoreDisplay() {
      if (scoreEl) {
        scoreEl.textContent = formatScore(score, quizQuestions.length);
      }
    }

    function updateProgressDisplay() {
      if (progressEl) {
        const completed = Math.min(currentIndex, quizQuestions.length);
        const percentage = Math.round((completed / quizQuestions.length) * 100);
        progressEl.style.width = `${percentage}%`;
        progressEl.setAttribute("aria-valuenow", String(percentage));
        progressEl.setAttribute("aria-valuetext", `${completed} of ${quizQuestions.length} questions completed`);
      }
    }

    function updateTimerDisplay() {
      if (!timerEl) {
        return;
      }
      timerEl.textContent = formatTimer(timeLeft);
      if (timeLeft > 0 && timeLeft <= 5) {
        timerEl.classList.add("warning", "low-time");
      } else {
        timerEl.classList.remove("warning", "low-time");
      }
    }

    function lockAnswers(correctIndex) {
      answerButtons.forEach(function (btn, idx) {
        btn.disabled = true;
        if (idx === correctIndex) {
          applyAnswerVisualState(btn, "correct");
        }
      });
    }

    function enableNextButton() {
      if (!nextEl) {
        return;
      }
      const isLastQuestion = currentIndex === quizQuestions.length - 1;
      if (isLastQuestion) {
        nextEl.textContent = "Show Results";
      }
      nextEl.disabled = false;
      setElementVisible(nextEl, true, nextVisibility);
    }

    function handleTimeOut() {
      stopTimer();
      if (isAnswered) {
        return;
      }
      isAnswered = true;
      const currentQuestion = quizQuestions[currentIndex];
      lockAnswers(currentQuestion.correct);
      enableNextButton();
    }

    function startTimer() {
      stopTimer();
      timeLeft = QUESTION_TIME_SECONDS;
      updateTimerDisplay();
      timerId = setInterval(function () {
        timeLeft = Math.max(0, timeLeft - 1);
        updateTimerDisplay();
        if (timeLeft <= 0) {
          handleTimeOut();
        }
      }, 1000);
    }

    function handleAnswerClick(selectedIndex) {
      if (isAnswered) {
        return;
      }
      isAnswered = true;
      stopTimer();

      const currentQuestion = quizQuestions[currentIndex];
      const selectedButton = answerButtons[selectedIndex];
      const isCorrect = selectedIndex === currentQuestion.correct;

      selectedButton.classList.add("selected");
      selectedButton.setAttribute("aria-pressed", "true");

      if (isCorrect) {
        score += 1;
        updateScoreDisplay();
      } else {
        applyAnswerVisualState(selectedButton, "incorrect");
      }

      lockAnswers(currentQuestion.correct);
      enableNextButton();
    }

    function loadQuestion() {
      isAnswered = false;
      answerButtons = [];

      const currentQuestion = quizQuestions[currentIndex];
      questionEl.textContent = currentQuestion.question;
      answersEl.innerHTML = "";

      const useListItems = answersEl.tagName === "UL" || answersEl.tagName === "OL";

      currentQuestion.answers.forEach(function (answerText, idx) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "answer-button";
        button.textContent = answerText;
        button.dataset.index = String(idx);
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", function () {
          handleAnswerClick(idx);
        });

        answerButtons.push(button);

        if (useListItems) {
          const li = document.createElement("li");
          li.appendChild(button);
          answersEl.appendChild(li);
        } else {
          answersEl.appendChild(button);
        }
      });

      if (nextEl) {
        nextEl.textContent = initialNextText;
        nextEl.disabled = true;
        if (nextVisibility && nextVisibility.wasInitiallyHidden) {
          setElementVisible(nextEl, false, nextVisibility);
        } else {
          setElementVisible(nextEl, true, nextVisibility);
        }
      }

      updateProgressDisplay();
      updateScoreDisplay();
      startTimer();
    }

    function showResults() {
      stopTimer();
      answersEl.innerHTML = "";
      answerButtons = [];

      const total = quizQuestions.length;
      const percentage = Math.round((score / total) * 100);
      questionEl.textContent = `Quiz Complete! You scored ${score} out of ${total} (${percentage}%).`;

      timeLeft = 0;
      updateTimerDisplay();
      updateScoreDisplay();
      if (progressEl) {
        progressEl.style.width = "100%";
        progressEl.setAttribute("aria-valuenow", "100");
        progressEl.setAttribute("aria-valuetext", `${total} of ${total} questions completed`);
      }

      if (nextEl) {
        nextEl.disabled = true;
        setElementVisible(nextEl, false, nextVisibility);
      }

      if (restartEl) {
        setElementVisible(restartEl, true, restartVisibility);
        restartEl.disabled = false;
      }
    }

    function handleNextClick() {
      if (!isAnswered) {
        return;
      }
      if (currentIndex < quizQuestions.length - 1) {
        currentIndex += 1;
        loadQuestion();
      } else {
        showResults();
      }
    }

    function restartQuiz() {
      stopTimer();
      currentIndex = 0;
      score = 0;
      isAnswered = false;

      if (restartEl && restartVisibility) {
        setElementVisible(restartEl, !restartVisibility.wasInitiallyHidden, restartVisibility);
      }

      loadQuestion();
    }

    if (nextEl) {
      nextEl.addEventListener("click", handleNextClick);
    }

    if (restartEl) {
      restartEl.addEventListener("click", restartQuiz);
    }

    loadQuestion();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initQuiz);
  } else {
    initQuiz();
  }
})();
