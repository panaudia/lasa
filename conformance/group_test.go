package conformance

import (
	"fmt"
	"testing"
	"time"

	"github.com/panaudia/lasa/connect"
	"github.com/panaudia/lasa/wire"
)

// TestGroupIsNotATransaction covers the §6.1 group rules from the wire.
// A group of any size is applied in full, never refused for its size
// (C-6.1-7). A refused op in a group is dropped alone and the rest of
// the group is applied (C-6.1-6); that half needs a write the space
// refuses, so it runs on ticketed fixtures only.
func TestGroupIsNotATransaction(t *testing.T) {
	eachFixture(t, func(t *testing.T, f *Fixture) {
		c := syncingClient(t, f, party{
			clientID:    "grp-c",
			entities:    []connect.Entity{{ID: "grp-e", Name: "G"}},
			permissions: appPerms,
		}, []string{""})

		// Far above any plausible delivery bound (the reference's is 64).
		const n = 300
		ops := make([]wire.StateMessage, n)
		for i := range ops {
			ops[i] = wire.Set{Key: fmt.Sprintf("app.big.k%03d", i), Value: []byte("v")}
		}
		write(t, c, wire.Group{Ops: ops})
		arrived := func() int {
			got := 0
			for i := 0; i < n; i++ {
				if _, ok := storeGet(c, fmt.Sprintf("app.big.k%03d", i)); ok {
					got++
				}
			}
			return got
		}
		all := waitCond(t, "every op of a large group echoed", func() bool { return arrived() == n })
		Check(t, "C-6.1-7", all, "a group of %d ops: %d applied", n, arrived())

		if !f.Ticketed {
			NotExercised(t, "C-6.1-6", "unticketed fixture: no write the space refuses")
			return
		}
		// app.* is granted by the ticket; lasa.space.* needs a role this
		// connection does not hold.
		write(t, c, wire.Group{Ops: []wire.StateMessage{
			wire.Set{Key: "app.grp.first", Value: []byte("1")},
			wire.Set{Key: "lasa.space.channel.gain.main", Value: []byte("1")},
			wire.Set{Key: "app.grp.last", Value: []byte("1")},
		}})
		applied := waitCond(t, "the allowed ops of a mixed group", func() bool {
			_, a := storeGet(c, "app.grp.first")
			_, b := storeGet(c, "app.grp.last")
			return a && b
		})
		refused := absentFor(300*time.Millisecond, func() bool {
			_, got := storeGet(c, "lasa.space.channel.gain.main")
			return got
		})
		Check(t, "C-6.1-6", applied && refused,
			"mixed group: allowed ops applied=%v, refused op kept out=%v", applied, refused)
	})
}
