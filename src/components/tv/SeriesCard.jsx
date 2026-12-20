import PosterCard from "../ui/PosterCard";

// A TV series shown with the shared PosterCard, linking to its series page (or `to`)
const SeriesCard = ({ series, badge, to }) => (
  <PosterCard
    to={to ?? `/tv/${series.id}`}
    badge={badge}
    movie={{
      _id: series.id,
      title: series.title,
      releaseYear: series.year,
      rating: series.rating,
      language: series.language,
      posterUrl: series.posterUrl,
    }}
  />
);

export default SeriesCard;
