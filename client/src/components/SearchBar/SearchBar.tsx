import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../Icon/Icon';
import './SearchBar.css';

interface SearchBarProps {
  onSearch: (query: string) => void;
}

function SearchBar({ onSearch }: SearchBarProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);
    onSearch(newQuery);
  };

  return (
    <div className="search">
      <Icon name="search" className="search__icon" />
      <input
        type="text"
        className="search__input"
        placeholder={t('home.searchPlaceholder')}
        aria-label={t('home.searchPlaceholder')}
        value={query}
        onChange={handleChange}
      />
      {query ? (
        <button
          type="button"
          className="search__clear"
          onClick={() => {
            setQuery('');
            onSearch('');
          }}
          aria-label={t('common.clearSearch')}
        >
          <Icon name="x" />
        </button>
      ) : (
        <span className="search__hint mono">{t('common.search')}</span>
      )}
    </div>
  );
}

export default SearchBar;
