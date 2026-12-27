import { Data, Effect } from 'effect'

class MissingPicture extends Data.TaggedError('MissingPicture')<{
  readonly status: number
}> {
  override get message() {
    return `the studio answered ${this.status} for a picture`
  }
}

/** The picture in a response, never the page that says why there is none. */
export function pictureBytes(response: Response) {
  return response.ok
    ? Effect.promise(() => response.bytes())
    : Effect.fail(new MissingPicture({ status: response.status }))
}
