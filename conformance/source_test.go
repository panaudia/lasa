package conformance

import (
	"context"
	"testing"
	"time"

	"github.com/panaudia/lasa/connect"
	"github.com/panaudia/lasa/wire"
)

// TestSourceSubscriptions covers §3.3 from the wire: on admission the
// space subscribes, unprompted, to the mono-object source of every
// entity the connection instantiates (C-3.3-1) and to the client's
// state source (C-3.3-2), and it needs no PUBLISH_NAMESPACE to do so
// (C-3.3-3). The polite client never publishes a namespace, so every
// subscription seen here arrived without one.
func TestSourceSubscriptions(t *testing.T) {
	eachFixture(t, func(t *testing.T, f *Fixture) {
		c := syncingClient(t, f, party{
			clientID: "src-c",
			entities: []connect.Entity{
				{ID: "src-speaks", Name: "Speaks"},
				{ID: "src-silent", Name: "Silent"}, // never sends
			},
			permissions: appPerms,
		}, []string{""})
		ctx, cancel := context.WithTimeout(context.Background(), dialTimeout)
		defer cancel()

		// Entity returns only once the space's SUBSCRIBE for that
		// entity's source has arrived and been accepted.
		pub, errSpeaks := c.Entity(ctx, "src-speaks")
		_, errSilent := c.Entity(ctx, "src-silent")
		subscribed := Check(t, "C-3.3-1", errSpeaks == nil && errSilent == nil,
			"source subscriptions: sending entity %v, silent entity %v", errSpeaks, errSilent)

		// The subscription carries packets: a pose sent on it reaches
		// the space and shows in another connection's presence.
		if subscribed {
			stop := make(chan struct{})
			defer close(stop)
			go func() {
				tk := time.NewTicker(10 * time.Millisecond)
				defer tk.Stop()
				for seq := uint64(0); ; seq++ {
					select {
					case <-stop:
						return
					case <-tk.C:
						pose := wire.Pose{X: 11, Y: float32(seq%100) * 0.001}
						_ = pub.WriteMonoObject(seq, &wire.MonoObjectPacket{Pose: &pose})
					}
				}
			}()
			w := mustDial(t, f, party{clientID: "src-w", entities: []connect.Entity{}})
			roster, rt, err := w.SubscribeRoster(ctx)
			if err != nil {
				t.Fatalf("subscribe presence: %v", err)
			}
			defer func() { _ = rt.Close() }()
			arrived := waitCond(t, "the published pose in presence", func() bool {
				for _, e := range roster.Snapshot() {
					if e.ID == "src-speaks" && e.Pose.X > 10.5 && e.Pose.X < 11.5 {
						return true
					}
				}
				return false
			})
			Check(t, "C-3.3-1", arrived, "packets sent on the subscribed source never reached the space")
		}

		// WriteState waits for the space's SUBSCRIBE to the state source;
		// the echo shows the op travelled on it.
		errWrite := c.WriteState(ctx, wire.Set{Key: "app.src", Value: []byte("v")})
		echoed := errWrite == nil && waitCond(t, "echo of app.src", func() bool { _, ok := storeGet(c, "app.src"); return ok })
		stateOK := Check(t, "C-3.3-2", echoed, "state source: write %v, echoed %v", errWrite, echoed)

		Check(t, "C-3.3-3", subscribed && stateOK,
			"the space did not subscribe to every source track of a client that published no namespace")
	})
}
