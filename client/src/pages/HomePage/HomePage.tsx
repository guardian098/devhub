import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projectsAPI } from '../../api/projects';
import type {
  Project,
  ProjectLikeState,
  ProjectMeta,
  ProjectSort,
} from '../../types/models';
import ProjectCard from '../../components/ProjectCard/ProjectCard';
import ProjectCover from '../../components/ProjectCover/ProjectCover';
import SearchBar from '../../components/SearchBar/SearchBar';
import Icon from '../../components/Icon/Icon';
import { getApiErrorMessage } from '../../utils/errors';
import { formatDate, getAvatarUrl } from '../../utils/display';
import './HomePage.css';

const PAGE_SIZE = 12;

function HomePage() {
  const { t, i18n } = useTranslation();

  const [meta, setMeta] = useState<ProjectMeta>({ categories: [], genres: [] });
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [genreId, setGenreId] = useState<number | undefined>();
  const [sort, setSort] = useState<ProjectSort>('newest');

  const [featured, setFeatured] = useState<Project | null>(null);
  const [globalTotal, setGlobalTotal] = useState<number | null>(null);

  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  const requestKey = `${search}|${categoryId ?? ''}|${genreId ?? ''}|${sort}|${page}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;

    projectsAPI
      .meta()
      .then((data) => {
        if (!cancelled) setMeta(data);
      })
      .catch(() => {
        // Фильтры не критичны: список проектов всё равно загрузится.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    projectsAPI
      .list({ sort: 'popular', limit: 1 })
      .then((data) => {
        if (cancelled) return;
        setFeatured(data.projects[0] ?? null);
        setGlobalTotal(data.total);
      })
      .catch(() => {
        // Герой остаётся с заглушкой, если подборка недоступна.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();

    projectsAPI
      .list(
        {
          search: search || undefined,
          category: categoryId,
          genre: genreId,
          sort,
          page,
          limit: PAGE_SIZE,
        },
        controller.signal,
      )
      .then((data) => {
        if (controller.signal.aborted) return;
        setProjects(data.projects);
        setTotal(data.total);
        setError('');
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setProjects([]);
        setTotal(0);
        setError(getApiErrorMessage(err, t, 'home.loadError'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [search, categoryId, genreId, sort, page, requestKey, t]);

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategoryId(undefined);
    setGenreId(undefined);
    setSort('newest');
    setPage(1);
  };

  const handleLikeChange = (projectId: number, state: ProjectLikeState) => {
    setProjects((current) =>
      current.map((project) =>
        project.id === projectId
          ? {
              ...project,
              likes_count: state.likes_count,
              is_liked: state.is_liked,
            }
          : project,
      ),
    );
    setFeatured((current) =>
      current && current.id === projectId
        ? { ...current, likes_count: state.likes_count, is_liked: state.is_liked }
        : current,
    );
  };

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const projectCount = globalTotal ?? total;
  const featuredAvatar = featured
    ? getAvatarUrl(featured.author.avatar_url, featured.author.username)
    : '';
  const featuredCategory = featured?.categories[0]?.name;

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="wrap home-hero__inner">
          <div className="home-hero__copy screen-in">
            <span className="kicker">{t('home.heroKicker')}</span>
            <h1>
              <span>{t('home.heroLine1')}</span>
              <span>{t('home.heroLine2')}</span>
              <span className="accent">{t('home.heroLine3')}</span>
            </h1>
            <p className="home-hero__lead">{t('home.heroLead')}</p>

            <figure className="hero-motto">
              <figcaption className="mono">{t('home.mottoLabel')}</figcaption>
              <blockquote>{t('home.motto')}</blockquote>
              <span className="hero-motto__author mono">{t('home.mottoAuthor')}</span>
            </figure>

            <div className="home-hero__actions">
              <button type="button" className="btn btn--primary" onClick={scrollToCatalog}>
                <Icon name="layout-grid" />
                {t('home.ctaCatalog')}
              </button>
              <Link to="/my-projects" className="btn btn--ghost">
                <Icon name="plus" />
                {t('home.ctaPublish')}
              </Link>
            </div>

            <span className="home-hero__note mono">
              <Icon name="circle-check" />
              {t('home.heroNote')}
            </span>

            <div className="home-stats">
              <div className="home-stats__item">
                <strong>{projectCount}</strong>
                <span>{t('home.statsProjects')}</span>
              </div>
              <div className="home-stats__item">
                <strong>{meta.categories.length || '—'}</strong>
                <span>{t('home.statsCategories')}</span>
              </div>
              <div className="home-stats__item">
                <strong>{meta.genres.length || '—'}</strong>
                <span>{t('home.statsGenres')}</span>
              </div>
              <div className="home-stats__item">
                <strong>24/7</strong>
                <span>{t('home.statsOpen')}</span>
              </div>
            </div>
          </div>

          <aside className="weekly screen-in" aria-label={t('home.weeklyTitle')}>
            <div className="weekly__head">
              <span>{t('home.weeklyKicker')}</span>
              <b>
                <i className="status-dot" />
                {t('home.weeklyBadge')}
              </b>
            </div>

            {featured ? (
              <>
                <Link to={`/project/${featured.id}`} className="weekly__cover-link">
                  <ProjectCover
                    title={featured.title}
                    coverUrl={featured.cover_url}
                    showTitle
                    subtitle={featuredCategory ?? t('home.weeklySub')}
                    eager
                  />
                </Link>

                <div className="weekly__telemetry">
                  <div>
                    <strong>{featured.likes_count.toLocaleString(i18n.language)}</strong>
                    <span>{t('home.weeklyLikes')}</span>
                  </div>
                  <div>
                    <strong>{featured.views_count.toLocaleString(i18n.language)}</strong>
                    <span>{t('home.weeklyViews')}</span>
                  </div>
                  <div>
                    <strong>{formatDate(featured.created_at, i18n.language)}</strong>
                    <span>{t('home.weeklyAdded')}</span>
                  </div>
                </div>

                <Link to={`/project/${featured.id}`} className="weekly__foot">
                  <span className="weekly__author">
                    <img src={featuredAvatar} alt={featured.author.username} />
                    {featured.author.username}
                  </span>
                  <span className="weekly__open">
                    {t('home.weeklyOpen')}
                    <Icon name="arrow-right" />
                  </span>
                </Link>
              </>
            ) : (
              <div className="weekly__empty">
                <Icon name="trophy" />
                <strong>{t('home.weeklyEmptyTitle')}</strong>
                <p>{t('home.weeklyEmptyText')}</p>
                <Link to="/my-projects" className="btn btn--primary btn--sm">
                  <Icon name="plus" />
                  {t('home.ctaPublish')}
                </Link>
              </div>
            )}
          </aside>
        </div>
      </section>

      <section className="catalog wrap" id="catalog">
        <div className="section-head">
          <div>
            <span className="kicker">{t('home.catalogKicker')}</span>
            <h2>{t('home.catalogTitle')}</h2>
          </div>
        </div>

        <div className="filters">
          <SearchBar onSearch={setSearchInput} />

          <div className="filters__row">
            <div className="chips">
              <button
                type="button"
                className={`chip ${categoryId === undefined ? 'is-active' : ''}`}
                onClick={() => {
                  setCategoryId(undefined);
                  setPage(1);
                }}
              >
                {t('home.filters.all')}
              </button>
              {meta.categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`chip ${categoryId === category.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setCategoryId(category.id);
                    setPage(1);
                  }}
                >
                  {category.name}
                </button>
              ))}
            </div>

            <span className="filters__count mono">
              {t('home.results', { count: total })}
            </span>
          </div>

          <div className="filters__row filters__row--controls">
            <div className="filters__selects">
              <label className="select-wrap">
                <span className="select-wrap__label">{t('home.filters.genres')}</span>
                <select
                  value={genreId ?? ''}
                  onChange={(event) => {
                    setGenreId(event.target.value ? Number(event.target.value) : undefined);
                    setPage(1);
                  }}
                >
                  <option value="">{t('home.allGenres')}</option>
                  {meta.genres.map((genre) => (
                    <option key={genre.id} value={genre.id}>
                      {genre.name}
                    </option>
                  ))}
                </select>
                <Icon name="chevron-down" />
              </label>

              <label className="select-wrap">
                <span className="select-wrap__label">{t('home.sortLabel')}</span>
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value as ProjectSort);
                    setPage(1);
                  }}
                >
                  <option value="newest">{t('home.sort.newest')}</option>
                  <option value="oldest">{t('home.sort.oldest')}</option>
                  <option value="popular">{t('home.sort.popular')}</option>
                  <option value="views">{t('home.sort.views')}</option>
                  <option value="title">{t('home.sort.title')}</option>
                </select>
                <Icon name="chevron-down" />
              </label>
            </div>

            <button type="button" className="btn btn--ghost btn--sm" onClick={resetFilters}>
              <Icon name="rotate-ccw" />
              {t('home.reset')}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="state">
            <span className="status-dot" />
            <p>{t('common.loading')}</p>
          </div>
        ) : error ? (
          <div className="state state--error">
            <Icon name="alert-triangle" />
            <p>{error}</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="state">
            <Icon name="search" />
            <strong>{t('home.nothingFound')}</strong>
            <p>{t('home.emptyHint')}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={resetFilters}>
              <Icon name="rotate-ccw" />
              {t('home.reset')}
            </button>
          </div>
        ) : (
          <div className="home-grid">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onLikeChange={handleLikeChange}
              />
            ))}
          </div>
        )}

        {!isLoading && !error && totalPages > 1 && (
          <nav className="pagination" aria-label={t('common.pageOf', { page, total: totalPages })}>
            <button
              type="button"
              className="pagination__btn"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
            >
              <Icon name="arrow-left" />
              {t('common.prev')}
            </button>
            <span className="pagination__info mono">
              {t('common.pageOf', { page, total: totalPages })}
            </span>
            <button
              type="button"
              className="pagination__btn"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages}
            >
              {t('common.next')}
              <Icon name="arrow-right" />
            </button>
          </nav>
        )}

        <div className="community-band">
          <div className="community-band__left">
            <span className="community-band__icon">
              <Icon name="users" />
            </span>
            <div>
              <strong>{t('home.communityTitle')}</strong>
              <span>{t('home.communityText')}</span>
            </div>
          </div>
          <Link to="/my-projects" className="community-band__link">
            {t('home.communityCta')}
            <Icon name="arrow-up-right" />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default HomePage;
