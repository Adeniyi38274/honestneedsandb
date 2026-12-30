const CLOUD = 'https://res.cloudinary.com/dctvil2gu/video/upload'

/** The community video. Its cover is a frame from the video itself, never a stock photo. */
export const COMMUNITY_VIDEO = {
  src: `${CLOUD}/v1779616053/modified-video_lotu6r.mp4`,
  poster: `${CLOUD}/so_10,w_1280,q_auto,f_auto/v1779616053/modified-video_lotu6r.jpg`,
}

/** The demo. The upload is HEVC, which many browsers can't play, so ask for H.264. */
export const DEMO_VIDEO = `${CLOUD}/vc_h264,q_auto/v1780898911/Honestneed_fgty7u.mp4`
