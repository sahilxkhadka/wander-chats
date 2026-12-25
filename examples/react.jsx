import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Snowfall } from 'wander-snow/react';

function App() {
  const weather = useRef(null);
  const [amount, setAmount] = useState(0.5);
  const [snowmen, setSnowmen] = useState(0);

  return (
    <>
      <h1>{snowmen ? `Snowmen built: ${snowmen}` : 'Roll one ball, put another on top'}</h1>
      <Snowfall ref={weather} amount={amount} start={35} snowman onSnowman={() => setSnowmen(n => n + 1)}>
        <textarea className="box" placeholder="Snow settles on whatever is inside" />
      </Snowfall>
      <label>
        How hard it snows <input type="range" min="0" max="1" step="0.1" value={amount} onChange={e => setAmount(Number(e.target.value))} />
      </label>
      <div className="row">
        <button onClick={() => weather.current.shake()}>Shake</button>
        <button onClick={() => weather.current.melt(4)}>Melt</button>
      </div>
    </>
  );
}

createRoot(document.querySelector('#root')).render(<StrictMode><App /></StrictMode>);
