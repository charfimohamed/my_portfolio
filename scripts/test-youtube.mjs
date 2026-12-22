// Deterministic substitute for the network layer. Exercise a cross-origin
// player, including the case where YouTube starts with captions selected.
export async function youtubeFixture(page) {
  const requests = [];
  await page.route('https://www.youtube-nocookie.com/embed/**', (route) => {
    requests.push(new URL(route.request().url()));
    return route.fulfill({ contentType: 'text/html', body: '<main>Demo loaded</main>' });
  });
  await page.route('https://www.youtube.com/iframe_api', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
        window.YT = {
          Player: class {
            constructor(frame, {events}) {
              this.frame = frame;
              this.events = events;
              this.time = Number(new URL(frame.src).searchParams.get('start'));
              this.cc = true;
              this.state = 1;
              window.testPlayer = this;
              events.onReady({target:this});
              this.playVideo();
            }
            getOptions() {return ['track']}
            setOption(type, key, value) {
              if(type === 'captions' && key === 'track') this.cc = !!value.languageCode;
            }
            getCurrentTime() {return this.time}
            getDuration() {return 82}
            getPlayerState() {return this.state}
            pauseVideo() {this.change(2)}
            playVideo() {this.change(1)}
            change(state) {
              this.state = state;
              this.events.onStateChange({target:this, data:state});
            }
            mute() {this.muted=true}
            unMute() {this.muted=false}
            isMuted() {return !!this.muted}
            getVolume() {return this.volume ?? 100}
            setVolume(value) {this.volume=value}
            seekTo(time) {this.time=time}
            destroy() {this.frame.remove();window.testPlayer=null}
          }
        };
        window.onYouTubeIframeAPIReady();
      `,
    }),
  );
  return requests;
}
