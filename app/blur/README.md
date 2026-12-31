通話の背景ぼかし(Web 版だけ)。`selfie_segmentation*` は Google の
[@mediapipe/selfie_segmentation](https://www.npmjs.com/package/@mediapipe/selfie_segmentation) 0.1.1675465747
をそのまま置いたもの(Apache-2.0、`LICENSE`)。人の形を見分ける計算はすべてブラウザーの中で行い、映像はどこにも送らない。
`blur.js` がつなぎ役で、ぼかしを使うときにだけ読み込まれる。
