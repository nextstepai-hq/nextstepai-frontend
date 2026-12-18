import { useState } from 'react'
import RoleArt from './RoleArt'

/** Course cover: the uploaded image when it loads, otherwise a topic illustration. */
const CourseCover = ({ course, className = '' }) => {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(course?.image_url) && !failed

  return (
    <div className={`art-frame ${className}`.trim()}>
      {showImage ? (
        <img
          src={course.image_url}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none"
        />
      ) : (
        <RoleArt title={`${course?.title || ''} ${course?.category || ''}`} seed={course?._id || course?.id} />
      )}
    </div>
  )
}

export default CourseCover
