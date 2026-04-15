import React, { useState, useContext, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './GamifiedQuizPage.css';
import config from '../config/config';
import { UserContext } from '../context/UserContext';
import { useMusic } from '../context/MusicContext';
import imgLectura      from '../media/LecturaSinFondo.png';
import imgCelebracion  from '../media/CelebracionSinFondo.png';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────
const FEEDBACK_SECS = 10; // segundos que el alumno tiene para leer el feedback

// ─────────────────────────────────────────────────────────────────────────────
// DATOS DEL CUESTIONARIO GAMIFICADO
// Solo los 3 experimentos de evaluación. Textos de feedback: 2-3 oraciones
// compactas pero informativas (Shute, 2008; Hattie & Timperley, 2007).
// ─────────────────────────────────────────────────────────────────────────────
const quizData = {
  'Color a la Llama': {
    pre: [
      {
        question: '¿Cuál es el color de la llama cuando se quema sodio?',
        options: ['Amarillo', 'Azul', 'Verde', 'Rojo'],
        answer: 0,
        feedbackCorrect:
          'El sodio emite luz amarilla (~589 nm) cuando sus electrones, excitados por el calor, regresan a su estado base. Es el mismo fenómeno que da color a las lámparas de sodio en las calles.',
        feedbackIncorrect:
          'La respuesta correcta es Amarillo. El sodio excita sus electrones con el calor y al volver a su estado base emiten luz amarilla (~589 nm), una longitud de onda única para este elemento.',
      },
      {
        question: '¿Qué se necesita para observar el color de la llama en un experimento?',
        options: ['Mechero Bunsen', 'Ácido clorhídrico', 'Agua destilada', 'Sodio puro'],
        answer: 0,
        feedbackCorrect:
          'El mechero Bunsen aporta la energía térmica que excita los electrones del metal para emitir luz visible. El ácido clorhídrico solo sirve para limpiar la varilla entre muestras.',
        feedbackIncorrect:
          'La respuesta es Mechero Bunsen. El ácido limpia la varilla, pero es el mechero quien excita los electrones del metal para que emitan su color característico.',
      },
      {
        question: '¿Qué elemento químico produce un color violeta en la llama?',
        options: ['Litio', 'Sodio', 'Potasio', 'Cobre'],
        answer: 2,
        feedbackCorrect:
          'El potasio produce llama violeta/lila. Cada elemento tiene su código de color único: litio → rojo, sodio → amarillo, potasio → violeta, cobre → verde.',
        feedbackIncorrect:
          'La respuesta correcta es Potasio. Cada metal emite un color único según la energía de sus electrones: litio es rojo, sodio amarillo, potasio violeta y cobre verde.',
      },
    ],
    post: [
      {
        question: '¿Qué causa el color amarillo en la llama al quemar sodio?',
        options: ['Electrones excitados que regresan a su estado base', 'Oxidación del sodio con el aire', 'Emisión de luz infrarroja visible'],
        answer: 0,
        feedbackCorrect:
          'Los electrones del sodio absorben calor, saltan a un orbital superior y al regresar emiten fotones de luz amarilla (~589 nm). Este proceso es la base de la espectroscopía de emisión atómica.',
        feedbackIncorrect:
          'La causa son los electrones excitados, no la oxidación. El electrón sube con el calor y al bajar emite exactamente la energía diferencial como luz amarilla visible.',
      },
      {
        question: '¿Qué color produce el cobre en la llama?',
        options: ['Verde', 'Azul', 'Rojo', 'Amarillo'],
        answer: 0,
        feedbackCorrect:
          'El cobre emite fotones en el rango verde (~510-520 nm). Por eso los fuegos artificiales verdes usan sales de cobre como agente colorante.',
        feedbackIncorrect:
          'El cobre produce llama verde (~510-520 nm). El rojo es del litio, el amarillo del sodio y el violeta del potasio. Cada elemento tiene su longitud de onda propia.',
      },
      {
        question: '¿Cómo se explica la emisión de luz en este experimento?',
        options: ['Excitación y desexcitación de electrones', 'Reacción química entre el metal y el oxígeno', 'Oxidación superficial del metal'],
        answer: 0,
        feedbackCorrect:
          'El calor excita el electrón a un orbital superior; al bajar emite un fotón de color fijo para ese elemento. No es una reacción química, es un proceso cuántico de emisión.',
        feedbackIncorrect:
          'El mecanismo correcto es la excitación electrónica, no una reacción química. El electrón sube con el calor y al volver emite un fotón de color específico del elemento.',
      },
    ],
  },

  'Experimento de Destilación': {
    pre: [
      {
        question: '¿Qué es la destilación?',
        options: [
          'Separación de líquidos por diferencias de punto de ebullición',
          'Separación de sólidos por filtración',
          'Proceso de congelación de líquidos',
          'Evaporación de agua',
        ],
        answer: 0,
        feedbackCorrect:
          'La destilación aprovecha que cada líquido hierve a temperatura distinta: el más volátil se evapora primero y se recoge por separado en el condensador. No crea sustancias nuevas, solo las separa.',
        feedbackIncorrect:
          'La respuesta es separación por diferencias de punto de ebullición. La filtración es para sólidos; la destilación usa el calor para separar líquidos según cuándo hierven.',
      },
      {
        question: '¿Cuál es el propósito de la destilación simple?',
        options: [
          'Separar componentes de una mezcla',
          'Crear nuevos compuestos químicos',
          'Aumentar la presión de un gas',
        ],
        answer: 0,
        feedbackCorrect:
          'La destilación es un proceso físico de separación: no crea ni destruye sustancias. Aprovecha la volatilidad diferente de cada componente para aislarlos de la mezcla.',
        feedbackIncorrect:
          'El propósito es separar componentes de una mezcla. No crea nuevas sustancias ni aumenta presiones; solo usa la diferencia de volatilidad como herramienta de separación.',
      },
      {
        question: '¿Qué instrumento se usa para calentar la mezcla en una destilación?',
        options: ['Mechero Bunsen', 'Termómetro', 'Condensador', 'Vaso de precipitados'],
        answer: 0,
        feedbackCorrect:
          'El mechero Bunsen calienta la mezcla hasta el punto de ebullición del componente más volátil. Sin calor no hay evaporación, y sin evaporación no hay destilación posible.',
        feedbackIncorrect:
          'La respuesta es Mechero Bunsen. El termómetro mide la temperatura, el condensador enfría el vapor, pero el mechero es el que inicia todo el proceso de separación.',
      },
    ],
    post: [
      {
        question: '¿Qué sucede durante el proceso de destilación?',
        options: [
          'El componente con menor punto de ebullición se evapora primero',
          'Los líquidos se mezclan aún más al calentarse',
          'La temperatura permanece constante durante todo el proceso',
        ],
        answer: 0,
        feedbackCorrect:
          'El componente más volátil llega primero a su punto de ebullición, se evapora y viaja al condensador para recuperarse como líquido puro. El menos volátil queda en el balón.',
        feedbackIncorrect:
          'El componente de menor punto de ebullición se evapora primero, no se mezcla más. La temperatura sube progresivamente hasta alcanzar el punto de ebullición de cada componente.',
      },
      {
        question: '¿Cómo se recupera el líquido evaporado en la destilación?',
        options: [
          'Mediante la condensación en el condensador',
          'Dejándolo evaporar completamente al ambiente',
          'Filtrando la mezcla con papel de filtro',
        ],
        answer: 0,
        feedbackCorrect:
          'El condensador enfría el vapor con agua fría que circula a su alrededor. Al bajar la temperatura, el gas se convierte de nuevo en líquido que se puede recolectar como destilado.',
        feedbackIncorrect:
          'Se recupera por condensación. Si se dejara evaporar libremente se perdería en el aire. La filtración es solo para sólidos, no para vapores.',
      },
      {
        question: '¿Cuál es una aplicación común de la destilación en la industria?',
        options: [
          'Purificación de agua',
          'Cocción de alimentos',
          'Refinación de petróleo',
          'Fabricación de vidrios',
        ],
        answer: 2,
        feedbackCorrect:
          'Las torres de destilación fraccionada separan el crudo por niveles: gasolina, diésel, queroseno y asfalto, según sus diferentes puntos de ebullición. Es la aplicación industrial más masiva.',
        feedbackIncorrect:
          'La respuesta es refinación de petróleo. Las torres fraccionadas separan el crudo usando los diferentes puntos de ebullición de cada derivado: gasolina, diésel, queroseno y asfalto.',
      },
    ],
  },

  'Pasta de Dientes para Elefantes': {
    pre: [
      {
        question: '¿Qué reacción química se utiliza en la "pasta de dientes para elefantes"?',
        options: [
          'Descomposición de peróxido de hidrógeno',
          'Oxidación de hierro',
          'Neutralización de ácidos',
          'Reducción de oxígeno',
        ],
        answer: 0,
        feedbackCorrect:
          'El H₂O₂ se descompone: 2H₂O₂ → 2H₂O + O₂. Con catalizador, la reacción es tan rápida y libera tanto oxígeno que el jabón lo atrapa en burbujas, formando la espuma espectacular.',
        feedbackIncorrect:
          'La reacción es la descomposición del H₂O₂: 2H₂O₂ → 2H₂O + O₂. No es oxidación ni neutralización; el catalizador acelera esta descomposición natural hasta hacerla casi instantánea.',
      },
      {
        question: '¿Qué gas se libera en la reacción de la "pasta de dientes para elefantes"?',
        options: ['Oxígeno', 'Hidrógeno', 'Dióxido de carbono', 'Nitrógeno'],
        answer: 0,
        feedbackCorrect:
          'Se libera O₂ en tal cantidad y velocidad que el jabón no puede dejar escapar todas las burbujas, formando la enorme columna de espuma. Una astilla encendida cerca se reactiva: confirma que es oxígeno.',
        feedbackIncorrect:
          'El gas liberado es Oxígeno (O₂), no hidrógeno ni CO₂. El O₂ queda atrapado por el jabón en burbujas que forman la espuma espectacular del experimento.',
      },
      {
        question: '¿Qué papel juega el jabón líquido en este experimento?',
        options: [
          'Atrapa el gas formando espuma',
          'Cambia el color de la mezcla',
          'Actúa como catalizador de la reacción',
          'Descompone el peróxido de hidrógeno',
        ],
        answer: 0,
        feedbackCorrect:
          'El jabón tiene surfactantes que forman películas alrededor del O₂ liberado, creando burbujas que no escapan. Sin jabón, el oxígeno simplemente se dispersaría en el aire sin efecto visual.',
        feedbackIncorrect:
          'El jabón atrapa el O₂ formando espuma. El catalizador (levadura o yoduro de potasio) es quien acelera la reacción; el jabón solo captura el gas en burbujas visibles.',
      },
    ],
    post: [
      {
        question: '¿Qué se necesita para iniciar la reacción en la "pasta de dientes para elefantes"?',
        options: ['Un catalizador', 'Calor externo', 'Luz ultravioleta', 'Agitación mecánica'],
        answer: 0,
        feedbackCorrect:
          'El catalizador (yoduro de potasio o levadura) reduce la energía de activación, haciendo que el H₂O₂ se descomponga explosivamente en vez de lentamente de forma natural.',
        feedbackIncorrect:
          'La respuesta es un catalizador. No se necesita calor ni agitación; el catalizador baja la energía de activación y dispara la descomposición rápida del H₂O₂.',
      },
      {
        question: '¿Qué observación principal se hace en este experimento?',
        options: [
          'La formación rápida de una gran cantidad de espuma',
          'El cambio de color de la solución',
          'La emisión de luz visible (quimioluminiscencia)',
        ],
        answer: 0,
        feedbackCorrect:
          'La espuma masiva y rápida evidencia el O₂ liberado. La reacción también es exotérmica: la espuma y el tubo estarán calientes al tacto, lo que confirma la liberación de energía.',
        feedbackIncorrect:
          'La observación principal es la espuma, no el color ni la luz. La espuma es la evidencia directa de la liberación masiva y rápida de oxígeno atrapado por el jabón.',
      },
      {
        question: '¿Por qué se utiliza peróxido de hidrógeno en la "pasta de dientes para elefantes"?',
        options: [
          'Porque se descompone fácilmente liberando oxígeno',
          'Porque reacciona lentamente con agua formando vapor',
          'Porque es un ácido fuerte que reacciona con metales',
        ],
        answer: 0,
        feedbackCorrect:
          'El H₂O₂ es naturalmente inestable y tiende a descomponerse en agua y oxígeno. Con catalizador, ese proceso se acelera miles de veces, liberando el O₂ que el jabón convierte en espuma.',
        feedbackIncorrect:
          'El H₂O₂ se usa porque se descompone liberando O₂. No es ácido fuerte ni reacciona lentamente con agua. Su inestabilidad natural, acelerada por el catalizador, produce la espuma.',
      },
    ],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
const GamifiedQuizPage = () => {
  const { experimentName, quizType } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(UserContext);

  // ── Estado del cuestionario ──────────────────────────────────────────────
  const [shuffledQuizData, setShuffledQuizData] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isCorrect, setIsCorrect] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [answers, setAnswers] = useState([]);

  // ── Audio global (mute compartido entre páginas) ─────────────────────────
  const { isMuted, toggleMute, getAudioCtx } = useMusic();

  // ── Estado de feedback ───────────────────────────────────────────────────
  const [continueEnabled, setContinueEnabled] = useState(false);
  const [feedbackCountdown, setFeedbackCountdown] = useState(FEEDBACK_SECS);

  // ── Refs de métricas ─────────────────────────────────────────────────────
  const attemptsByQuestionRef = useRef([]);
  const timeByQuestionMsRef = useRef([]);
  const quizStartTimeRef = useRef(0);
  const questionStartTimeRef = useRef(0);
  const correctCountRef = useRef(0);

  // ── Ref de isMuted para closures de audio (en sync con el contexto) ──────
  const isMutedRef = useRef(false);

  // ── Refs de timers ───────────────────────────────────────────────────────
  const feedbackTimerRef = useRef(null);

  // ── Estado del personaje lector y resaltado de palabras ─────────────────
  const [isSpeaking, setIsSpeaking]   = useState(false);
  const [ttsCharIndex, setTtsCharIndex] = useState(-1);
  const [ttsText, setTtsText]           = useState('');
  const pendingSpeakRef = useRef(null); // fix bug Chrome: cancel→speak inmediato


  // ── Sync isMuted (del contexto) → ref local para closures de audio ───────
  useEffect(() => {
    isMutedRef.current = isMuted;
    if (isMuted) cancelSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMuted]);

  // getAudioCtx viene del MusicContext global (AudioContext compartido)

  // ── Efectos de sonido (Web Audio API, sin archivos externos) ────────────
  const playSound = useCallback((type) => {
    if (isMutedRef.current) return;
    try {
      const ctx = getAudioCtx();
      const now = ctx.currentTime;

      if (type === 'select') {
        // Tick suave
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(900, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.start(now); osc.stop(now + 0.07);
      }

      if (type === 'correct') {
        // Arpegio ascendente Do-Mi-Sol (positivo, no infantil)
        [[523.25, 0], [659.25, 0.13], [783.99, 0.26]].forEach(([freq, delay]) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain); gain.connect(ctx.destination);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + delay);
          gain.gain.setValueAtTime(0.13, now + delay);
          gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.35);
          osc.start(now + delay); osc.stop(now + delay + 0.36);
        });
      }

      if (type === 'incorrect') {
        // Descenso suave y neutro (no punitivo — Shute, 2008)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.25);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now); osc.stop(now + 0.36);
      }
    } catch (e) {
      console.warn('Sound effect unavailable:', e);
    }
  }, [getAudioCtx]);

  // ── Text-to-Speech (Web Speech API, voz es-ES) ───────────────────────────
  const speakText = useCallback((text) => {
    if (isMutedRef.current) return;
    if (!window.speechSynthesis) return;

    // Cancela cualquier speak pendiente o en curso
    clearTimeout(pendingSpeakRef.current);
    window.speechSynthesis.cancel();

    setTtsText(text);
    setTtsCharIndex(-1);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang   = 'es-ES';
    utterance.rate   = 0.88;
    utterance.volume = 0.9;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend   = () => { setIsSpeaking(false); setTtsCharIndex(-1); };
    utterance.onerror = () => { setIsSpeaking(false); setTtsCharIndex(-1); };
    // Fix bug Chrome: onboundary no dispara si speak() va inmediatamente tras cancel()
    utterance.onboundary = (e) => {
      if (e.name === 'word') setTtsCharIndex(e.charIndex);
    };

    // Pequeña pausa (50 ms) para que Chrome registre el cancel antes del nuevo speak
    pendingSpeakRef.current = setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 50);
  }, []);

  const cancelSpeech = useCallback(() => {
    clearTimeout(pendingSpeakRef.current);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setTtsCharIndex(-1);
  }, []);

  // ── TTS al cambiar de pregunta ───────────────────────────────────────────
  useEffect(() => {
    if (shuffledQuizData.length > 0 && !confirmed && !showResult) {
      const q = shuffledQuizData[currentQuestionIndex];
      if (q) speakText(`Pregunta ${currentQuestionIndex + 1}: ${q.question}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionIndex, shuffledQuizData.length]);

  // ── Limpieza al desmontar (la música sigue en el contexto global) ────────
  useEffect(() => {
    return () => {
      cancelSpeech();
      clearInterval(feedbackTimerRef.current);
    };
  }, [cancelSpeech]);

  // ── Shuffle ──────────────────────────────────────────────────────────────
  const shuffleOptions = (question) => {
    const options = [...question.options];
    const correctAnswer = options[question.answer];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    return { ...question, options, answer: options.indexOf(correctAnswer) };
  };

  useEffect(() => {
    const data = quizData[experimentName]?.[quizType];
    if (!data) return;
    const shuffled = data.map(shuffleOptions);
    setShuffledQuizData(shuffled);
    setAnswers(Array(shuffled.length).fill(null));
    attemptsByQuestionRef.current = Array(shuffled.length).fill(0);
    timeByQuestionMsRef.current = Array(shuffled.length).fill(0);
    quizStartTimeRef.current = Date.now();
    questionStartTimeRef.current = Date.now();
  }, [experimentName, quizType]);

  // ── Tiempo por pregunta ──────────────────────────────────────────────────
  const finalizeCurrentQuestionTime = () => {
    const elapsed = Date.now() - questionStartTimeRef.current;
    timeByQuestionMsRef.current[currentQuestionIndex] =
      (timeByQuestionMsRef.current[currentQuestionIndex] || 0) + Math.max(0, Math.round(elapsed));
    questionStartTimeRef.current = Date.now();
  };

  // ── Seleccionar opción ───────────────────────────────────────────────────
  const handleOptionSelect = (index) => {
    if (confirmed) return;
    playSound('select');
    attemptsByQuestionRef.current[currentQuestionIndex] =
      (attemptsByQuestionRef.current[currentQuestionIndex] || 0) + 1;
    setSelectedOption(index);
  };

  // ── Confirmar respuesta ──────────────────────────────────────────────────
  const handleConfirm = () => {
    if (selectedOption === null) return;
    finalizeCurrentQuestionTime();

    const question = shuffledQuizData[currentQuestionIndex];
    const correct = selectedOption === question.answer;
    if (correct) correctCountRef.current += 1;

    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = selectedOption;
    setAnswers(newAnswers);

    setIsCorrect(correct);
    setConfirmed(true);
    setContinueEnabled(false);
    setFeedbackCountdown(FEEDBACK_SECS);

    // Sonido
    playSound(correct ? 'correct' : 'incorrect');

    // TTS del feedback
    speakText(correct ? question.feedbackCorrect : question.feedbackIncorrect);

    // Timer de 10 segundos → habilita el botón Continuar
    clearInterval(feedbackTimerRef.current);
    let secs = FEEDBACK_SECS;
    feedbackTimerRef.current = setInterval(() => {
      secs -= 1;
      setFeedbackCountdown(secs);
      if (secs <= 0) {
        clearInterval(feedbackTimerRef.current);
        setContinueEnabled(true);
      }
    }, 1000);
  };

  // ── Saltar lectura (cancela TTS y habilita botón inmediatamente) ─────────
  const handleSkipReading = () => {
    cancelSpeech();
    clearInterval(feedbackTimerRef.current);
    setFeedbackCountdown(0);
    setContinueEnabled(true);
  };

  // ── Continuar → siguiente pregunta o resultado ───────────────────────────
  const handleContinue = () => {
    cancelSpeech();
    clearInterval(feedbackTimerRef.current);

    if (currentQuestionIndex < shuffledQuizData.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedOption(null);
      setConfirmed(false);
      setIsCorrect(null);
      setContinueEnabled(false);
      setFeedbackCountdown(FEEDBACK_SECS);
      questionStartTimeRef.current = Date.now();
    } else {
      handleSubmit(answers);
    }
  };

  // ── Envío al backend (igual al QuizPage original) ────────────────────────
  const handleSubmit = async (finalAnswers) => {
    let correct = 0;
    let incorrect = 0;
    const detail = [];

    finalAnswers.forEach((answer, index) => {
      if (answer === shuffledQuizData[index].answer) { correct++; detail.push(1); }
      else { incorrect++; detail.push(0); }
    });

    setShowResult(true);

    const allExperiments = [
      'Color a la Llama', 'Sublimación del Yodo Sólido', 'Experimento de Destilación',
      'Ley de Gases', 'Experimento de Rutherford', 'Sodio Metálico y Agua',
      'Camaleón Químico', 'Lluvia Dorada', 'Identificación Ácido-base',
      'Pasta de Dientes para Elefantes', 'Solución conductora',
    ];
    const quizIndex = allExperiments.indexOf(experimentName) + 1;
    const type = quizType === 'pre' ? 'pre' : 'post';
    const values = detail.join('');
    const attemptsByQuestion = attemptsByQuestionRef.current.map((v) => Math.max(0, Number(v) || 0));
    const attemptsTotal = attemptsByQuestion.reduce((sum, v) => sum + v, 0);
    const timeByQuestionMs = timeByQuestionMsRef.current.map((v) => Math.max(0, Math.round(Number(v) || 0)));
    const totalTimeMs = Math.max(0, Date.now() - quizStartTimeRef.current);
    const accuracyPercentage = Number(((correct / shuffledQuizData.length) * 100).toFixed(2));

    try {
      await fetch(`${config.backendUrl}/updateQuiz/${user.username}/quiz${quizIndex}/${type}/${values}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({
          metrics: { correctCount: correct, incorrectCount: incorrect, totalQuestions: shuffledQuizData.length, accuracyPercentage, attemptsTotal, attemptsByQuestion, timeByQuestionMs, totalTimeMs },
        }),
      });
      const progressIndex = quizIndex * 5 - (type === 'pre' ? 1 : 0);
      await fetch(`${config.backendUrl}/updateStudent/${user.username}/prog/${progressIndex}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
      });
    } catch (err) {
      console.error('Error al actualizar el quiz:', err);
    }
  };

  // ── Reintentar ───────────────────────────────────────────────────────────
  const handleRetry = () => {
    cancelSpeech();
    clearInterval(feedbackTimerRef.current);
    const data = quizData[experimentName]?.[quizType];
    if (!data) return;
    const shuffled = data.map(shuffleOptions);
    setShuffledQuizData(shuffled);
    setAnswers(Array(shuffled.length).fill(null));
    attemptsByQuestionRef.current = Array(shuffled.length).fill(0);
    timeByQuestionMsRef.current = Array(shuffled.length).fill(0);
    quizStartTimeRef.current = Date.now();
    questionStartTimeRef.current = Date.now();
    correctCountRef.current = 0;
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setConfirmed(false);
    setIsCorrect(null);
    setShowResult(false);
    setContinueEnabled(false);
    setFeedbackCountdown(FEEDBACK_SECS);
  };

  // ── Resaltado de palabras TTS ────────────────────────────────────────────
  const renderHighlighted = (text) => {
    if (!text) return null;
    if (ttsCharIndex < 0 || ttsText !== text) return <span>{text}</span>;

    // Tokeniza preservando espacios para mapear charIndex → token
    const tokens = [];
    const regex = /\S+|\s+/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
      tokens.push({ text: match[0], start: match.index });
    }

    // Token cuyo rango cubre el charIndex actual = palabra en curso
    let currentIdx = -1;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (!/^\s+$/.test(t.text) &&
          t.start <= ttsCharIndex &&
          t.start + t.text.length > ttsCharIndex) {
        currentIdx = i;
        break;
      }
    }
    // Primer token no-espacio después del actual = siguiente palabra
    let nextIdx = -1;
    for (let i = currentIdx + 1; i < tokens.length; i++) {
      if (!/^\s+$/.test(tokens[i].text)) { nextIdx = i; break; }
    }

    return tokens.map((token, i) => {
      if (i === currentIdx) return <span key={i} className="gq-word--current">{token.text}</span>;
      if (i === nextIdx)    return <span key={i} className="gq-word--next">{token.text}</span>;
      return <span key={i}>{token.text}</span>;
    });
  };

  // ── Helpers ──────────────────────────────────────────────────────────────
  const currentQuestion = shuffledQuizData[currentQuestionIndex];
  const totalQuestions = shuffledQuizData.length;
  const progressPct = totalQuestions > 0 ? (currentQuestionIndex / totalQuestions) * 100 : 0;
  const correctAnswerText = currentQuestion && confirmed && !isCorrect
    ? currentQuestion.options[currentQuestion.answer]
    : null;
  const feedbackText = currentQuestion && confirmed
    ? (isCorrect ? currentQuestion.feedbackCorrect : currentQuestion.feedbackIncorrect)
    : null;

  // ─────────────────────────────────────────────────────────────────────────
  // PANTALLA DE RESULTADO
  // ─────────────────────────────────────────────────────────────────────────
  if (showResult) {
    const correct = answers.filter((a, i) => a === shuffledQuizData[i]?.answer).length;
    const pct = Math.round((correct / totalQuestions) * 100);
    const stars = pct === 100 ? 3 : pct >= 67 ? 2 : pct >= 34 ? 1 : 0;
    const message =
      stars === 3 ? '¡Perfecto! Dominaste el tema antes de entrar al laboratorio.' :
      stars === 2 ? '¡Buen trabajo! Tienes buenas bases para el experimento.' :
      stars === 1 ? 'Puedes mejorar. El laboratorio te ayudará a reforzar estos conceptos.' :
      'No te preocupes, el laboratorio es exactamente para aprender esto.';

    return (
      <div className="gq-page">
        <div className="gq-summary">
          <img src={imgCelebracion} alt="Celebración" className="gq-summary__celebration" />
          <div className="gq-summary__stars">
            {[1, 2, 3].map((s) => (
              <span key={s} className={`gq-star ${s <= stars ? 'gq-star--lit' : 'gq-star--dim'}`}
                style={{ animationDelay: `${(s - 1) * 0.18}s` }}>★</span>
            ))}
          </div>
          <h2 className="gq-summary__score">{correct} / {totalQuestions} correctas</h2>
          <p className="gq-summary__message">{message}</p>
          <div className="gq-summary__actions">
            <button className="gq-btn gq-btn--secondary" onClick={handleRetry}>Intentar de nuevo</button>
            <button className="gq-btn gq-btn--primary" onClick={() => navigate(`/experiment/${experimentName}`)}>
              Ir al laboratorio →
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER PRINCIPAL
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="gq-page">
      {/* ── Navbar ── */}
      <nav className="gq-nav">
        <button className="gq-nav__back" onClick={() => { cancelSpeech(); navigate(`/experiment/${experimentName}`); }}>
          ← Volver
        </button>
        <span className="gq-nav__title">
          {quizType === 'pre' ? 'Pre-Cuestionario' : 'Post-Cuestionario'}: {experimentName}
        </span>
        <div className="gq-nav__right">
          <span className="gq-nav__counter">{currentQuestionIndex + 1} / {totalQuestions}</span>
          <button
            className={`gq-btn-mute ${isMuted ? 'gq-btn-mute--muted' : ''}`}
            onClick={toggleMute}
            title={isMuted ? 'Activar sonido' : 'Silenciar'}
            aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      </nav>

      {/* ── Barra de progreso del cuestionario ── */}
      <div className="gq-progress-track">
        <div className="gq-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* ── Personaje lector (fijo abajo-izquierda, sobre el panel de feedback) ── */}
      <div className={`gq-character-wrap ${isSpeaking ? 'gq-character-wrap--reading' : ''} ${confirmed ? 'gq-character-wrap--above-feedback' : ''}`}>
        <img src={imgLectura} alt="Personaje leyendo" className="gq-character-img" />
      </div>

      {/* ── Tarjeta de pregunta ── */}
      <div className="gq-card">
        <p className="gq-card__label">Pregunta {currentQuestionIndex + 1}</p>
        <h2 className="gq-card__question">{currentQuestion.question}</h2>

        {/* Opciones */}
        <div className="gq-options">
          {currentQuestion.options.map((option, index) => {
            let cls = 'gq-option';
            if (confirmed) {
              if (index === currentQuestion.answer)   cls += ' gq-option--correct';
              else if (index === selectedOption)       cls += ' gq-option--incorrect';
              else                                     cls += ' gq-option--disabled';
            } else if (selectedOption === index) {
              cls += ' gq-option--selected';
            }
            return (
              <button key={index} className={cls} onClick={() => handleOptionSelect(index)} disabled={confirmed}>
                <span className="gq-option__marker">{String.fromCharCode(65 + index)}</span>
                <span className="gq-option__text">{option}</span>
              </button>
            );
          })}
        </div>

        {/* Botón confirmar */}
        {!confirmed && (
          <button className="gq-btn gq-btn--primary gq-btn--confirm" onClick={handleConfirm} disabled={selectedOption === null}>
            Confirmar respuesta
          </button>
        )}
      </div>

      {/* ── Panel de feedback ── */}
      {confirmed && (
        <div className={`gq-feedback ${isCorrect ? 'gq-feedback--correct' : 'gq-feedback--incorrect'}`}>
          <div className="gq-feedback__header">
            <span className="gq-feedback__icon">{isCorrect ? '✓' : '✗'}</span>
            <div>
              <p className="gq-feedback__verdict">
                {isCorrect ? '¡Correcto!' : 'Respuesta incorrecta'}
              </p>
              {!isCorrect && correctAnswerText && (
                <p className="gq-feedback__correct-answer">
                  Respuesta correcta: <strong>{correctAnswerText}</strong>
                </p>
              )}
            </div>
          </div>

          <p className="gq-feedback__explanation">{renderHighlighted(feedbackText)}</p>

          <div className="gq-feedback__footer">
            {/* Botón continuar: deshabilitado hasta que termina el timer */}
            <button
              className={`gq-btn gq-btn--continue ${!continueEnabled ? 'gq-btn--continue-waiting' : ''}`}
              onClick={handleContinue}
              disabled={!continueEnabled}
            >
              {continueEnabled
                ? (currentQuestionIndex < shuffledQuizData.length - 1 ? 'Continuar →' : 'Ver resultado →')
                : `Continuar (${feedbackCountdown}s)`}
            </button>

            {/* Skip: cancela TTS y habilita el botón */}
            {!continueEnabled && (
              <button className="gq-btn-skip" onClick={handleSkipReading}>
                Saltar lectura ›
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default GamifiedQuizPage;
