import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SettingsPage from '../../components/SettingsPage';

export default function SentenceListenSettings() {
  const navigate = useNavigate();
  const [count, setCount] = useState(10);

  const settings = [
    {
      label: '題數',
      options: [
        { value: 5,  icon: '⚡', text: '5 題' },
        { value: 10, icon: '📚', text: '10 題' },
        { value: 15, icon: '🏆', text: '15 題' },
      ],
      selected: count,
      onChange: v => setCount(Number(v)),
    },
  ];

  return (
    <SettingsPage
      title="英文聽句"
      icon="👂"
      settings={settings}
      onStart={() => navigate('/sentence-listen/play', { state: { count } })}
    />
  );
}
