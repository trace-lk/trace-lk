import { useState } from 'react';
import { availableBlogPhotos } from '../data/blogData';

// Only advance to another photo belonging to this article.
export function useBlogPhotos(images) {
  const [failed, setFailed] = useState([]);
  const photos = availableBlogPhotos(images, failed);
  function onPhotoError(event) {
    const src = event.currentTarget.getAttribute('src');
    setFailed(previous => [...previous, src]);
  }
  return { photos, onPhotoError };
}
