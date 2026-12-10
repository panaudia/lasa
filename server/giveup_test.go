package server

import "testing"

// These two tests document the give-up distance with no redundancy
// declaration made to the depacketizer: a missing frame is held until
// the packet 8 ahead arrives, whatever the sender is doing.

func TestDepacketizerUndeclaredGiveUpIsEight(t *testing.T) {
	r := &recorder{}
	d := NewDepacketizer(r)
	for seq := uint64(0); seq < 5; seq++ {
		d.WritePacket(seq, mk(t, seq, false, true, 0))
	}
	// seq 5 is lost. Nothing more is released through seq 12.
	for seq := uint64(6); seq <= 12; seq++ {
		d.WritePacket(seq, mk(t, seq, false, true, 0))
		if len(r.events) != 5 {
			t.Fatalf("released at seq %d, before the packet 8 ahead of the loss: %d events", seq, len(r.events))
		}
	}
	// seq 13 = 5 + 8 proves it: one Lost, then the seven held frames
	// and this one, eight frames at once.
	d.WritePacket(13, mk(t, 13, false, true, 0))
	expect(t, r, []recEvent{frame(0), frame(1), frame(2), frame(3), frame(4),
		lost(5), frame(6), frame(7), frame(8), frame(9), frame(10), frame(11), frame(12), frame(13)})
}

func TestGroupUndeclaredGiveUpIsEight(t *testing.T) {
	r := &groupRecorder{}
	g := NewGroupDepacketizer(2, r)
	a, b := g.Member(0), g.Member(1)
	send := func(seq uint64, loseB bool) {
		a.WritePacket(seq, mkm(t, 0, seq, true, 0))
		if !loseB {
			b.WritePacket(seq, mkm(t, 1, seq, true, 0))
		}
	}
	for seq := uint64(0); seq < 5; seq++ {
		send(seq, false)
	}
	send(5, true) // member 1 loses seq 5 and carries on
	// The whole set is held through seq 12, both members included.
	for seq := uint64(6); seq <= 12; seq++ {
		send(seq, false)
		if len(r.frames) != 5 {
			t.Fatalf("released at seq %d: %v", seq, seqs(r.frames))
		}
	}
	send(13, false)
	wantSeqs(t, r.frames, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13)
	if f := r.frames[5]; !f.chans[0].Present || f.chans[1].Present {
		t.Fatalf("seq 5: %+v", f.chans)
	}
}

// With the declared redundancy given, a missing frame is given up at
// declared + 2 (capped at 8): no copy can sit further ahead than the
// declaration, and one more packet tolerates a single reordering.
func TestDepacketizerGiveUpFollowsDeclaration(t *testing.T) {
	for _, tc := range []struct{ declared, giveUp int }{{0, 2}, {1, 3}, {2, 4}, {5, 7}, {6, 8}, {7, 8}} {
		r := &recorder{}
		d := NewDepacketizer(r)
		d.SetRedundancy(tc.declared)
		for seq := uint64(0); seq < 5; seq++ {
			d.WritePacket(seq, mk(t, seq, false, true, 0))
		}
		// seq 5 lost, no copies sent. Held until 5 + giveUp arrives.
		want := []recEvent{frame(0), frame(1), frame(2), frame(3), frame(4)}
		last := uint64(5 + tc.giveUp)
		for seq := uint64(6); seq < last; seq++ {
			d.WritePacket(seq, mk(t, seq, false, true, 0))
			if len(r.events) != 5 {
				t.Fatalf("declared %d: released at seq %d, before seq %d", tc.declared, seq, last)
			}
		}
		d.WritePacket(last, mk(t, last, false, true, 0))
		want = append(want, lost(5))
		for seq := uint64(6); seq <= last; seq++ {
			want = append(want, frame(seq))
		}
		expect(t, r, want)
		// Back on the fast path, nothing held.
		d.WritePacket(last+1, mk(t, last+1, false, true, 0))
		if got := len(r.events); got != len(want)+1 || d.pendingCount != 0 {
			t.Fatalf("declared %d: not back in order: %d events, %d pending", tc.declared, got, d.pendingCount)
		}
	}
}

// A copy at exactly the declared offset still repairs: it arrives one
// packet before the give-up.
func TestDepacketizerRepairAtDeclaredOffset(t *testing.T) {
	for _, declared := range []int{1, 2, 4, 7} {
		r := &recorder{}
		d := NewDepacketizer(r)
		d.SetRedundancy(declared)
		off := uint8(declared)
		const lostSeq = 20
		for seq := uint64(0); seq <= lostSeq+uint64(declared); seq++ {
			if seq == lostSeq {
				continue
			}
			o := off
			if seq < uint64(off) {
				o = 0
			}
			d.WritePacket(seq, mk(t, seq, false, true, o))
		}
		st := d.Stats()
		if st.Recovered != 1 || st.Lost != 0 || int(st.Delivered) != lostSeq+declared+1 {
			t.Fatalf("declared %d: %+v", declared, st)
		}
		for i, e := range r.events {
			if e.lost || e.seq != uint64(i) || string(e.audio) != string(audioFor(uint64(i))) {
				t.Fatalf("declared %d: event %d is %+v", declared, i, e)
			}
		}
	}
}

// One packet of reordering is not a loss, even with nothing declared.
func TestDepacketizerDeclaredZeroToleratesOneReorder(t *testing.T) {
	r := &recorder{}
	d := NewDepacketizer(r)
	d.SetRedundancy(0)
	for _, seq := range []uint64{0, 1, 3, 2, 4, 6, 5, 7} {
		d.WritePacket(seq, mk(t, seq, false, true, 0))
	}
	expect(t, r, []recEvent{frame(0), frame(1), frame(2), frame(3), frame(4), frame(5), frame(6), frame(7)})
	if st := d.Stats(); st.Lost != 0 || st.Late != 0 {
		t.Fatalf("stats %+v", st)
	}
}

// After the give-up the original is late and a copy beyond the
// declaration is ignored: the frame is never delivered twice.
func TestDepacketizerDeclaredZeroLateAndOverDeclaredCopy(t *testing.T) {
	r := &recorder{}
	d := NewDepacketizer(r)
	d.SetRedundancy(0)
	for seq := uint64(0); seq < 5; seq++ {
		d.WritePacket(seq, mk(t, seq, false, true, 0))
	}
	d.WritePacket(6, mk(t, 6, false, true, 0))
	d.WritePacket(7, mk(t, 7, false, true, 0)) // proves 5 lost
	d.WritePacket(8, mk(t, 8, false, true, 3)) // a copy of 5, beyond the declaration
	d.WritePacket(5, mk(t, 5, false, true, 0)) // the original, late
	expect(t, r, []recEvent{frame(0), frame(1), frame(2), frame(3), frame(4), lost(5), frame(6), frame(7), frame(8)})
	if st := d.Stats(); st.Lost != 1 || st.Late != 1 || st.Recovered != 0 {
		t.Fatalf("stats %+v", st)
	}
}

// groupSend feeds frame seq from every member except those in lose.
func groupSend(t *testing.T, g *GroupDepacketizer, n int, seq uint64, off uint8, lose ...int) {
	t.Helper()
	for i := 0; i < n; i++ {
		skip := false
		for _, l := range lose {
			skip = skip || l == i
		}
		if skip {
			continue
		}
		o := off
		if seq < uint64(off) {
			o = 0
		}
		g.Member(i).WritePacket(seq, mkm(t, i, seq, true, o))
	}
}

// Own-track evidence: a member that loses one packet and carries on
// proves the loss with its own packet declared + 2 later, and the set
// is released then, not at 8.
func TestGroupOwnTrackEvidenceReleasesALoss(t *testing.T) {
	r := &groupRecorder{}
	g := NewGroupDepacketizer(3, r)
	g.SetRedundancy(0)
	for seq := uint64(0); seq < 5; seq++ {
		groupSend(t, g, 3, seq, 0)
	}
	groupSend(t, g, 3, 5, 0, 1) // member 1 loses seq 5
	groupSend(t, g, 3, 6, 0)
	wantSeqs(t, r.frames, 0, 1, 2, 3, 4)
	// Members 0 and 2 reaching seq 7 prove nothing about member 1.
	g.Member(0).WritePacket(7, mkm(t, 0, 7, true, 0))
	g.Member(2).WritePacket(7, mkm(t, 2, 7, true, 0))
	wantSeqs(t, r.frames, 0, 1, 2, 3, 4)
	// Member 1's own seq 7 does.
	g.Member(1).WritePacket(7, mkm(t, 1, 7, true, 0))
	wantSeqs(t, r.frames, 0, 1, 2, 3, 4, 5, 6, 7)
	f := r.frames[5]
	if !f.chans[0].Present || f.chans[1].Present || !f.chans[2].Present || !f.chans[1].AudioLikely {
		t.Fatalf("seq 5: %+v", f.chans)
	}
	if m := g.MemberStats(1); m.Lost != 1 || m.Late != 0 {
		t.Fatalf("member 1: %+v", m)
	}
	for _, i := range []int{0, 2} {
		if m := g.MemberStats(i); m.Lost != 0 || m.Late != 0 {
			t.Fatalf("member %d penalised: %+v", i, m)
		}
	}
}

// A frame lost on every member (one lost UDP packet can carry several
// members' datagrams) is released on the members' own evidence too.
func TestGroupOwnTrackEvidenceWholeFrameLoss(t *testing.T) {
	r := &groupRecorder{}
	g := NewGroupDepacketizer(2, r)
	g.SetRedundancy(0)
	for seq := uint64(0); seq < 5; seq++ {
		groupSend(t, g, 2, seq, 0)
	}
	groupSend(t, g, 2, 6, 0) // seq 5 lost on both
	wantSeqs(t, r.frames, 0, 1, 2, 3, 4)
	groupSend(t, g, 2, 7, 0)
	wantSeqs(t, r.frames, 0, 1, 2, 3, 4, 5, 6, 7)
	if f := r.frames[5]; f.chans[0].Present || f.chans[1].Present {
		t.Fatalf("seq 5: %+v", f.chans)
	}
	if s := g.Stats(); s.Lost != 1 {
		t.Fatalf("frame stats %+v", s)
	}
}

// A copy at the declared offset repairs the member's frame and the set
// releases complete, before the give-up.
func TestGroupOwnTrackEvidenceRepairAtDeclaredOffset(t *testing.T) {
	r := &groupRecorder{}
	g := NewGroupDepacketizer(2, r)
	g.SetRedundancy(2)
	for seq := uint64(0); seq < 10; seq++ {
		groupSend(t, g, 2, seq, 2)
	}
	groupSend(t, g, 2, 10, 2, 1) // member 1 loses seq 10
	groupSend(t, g, 2, 11, 2)
	if n := len(r.frames); n != 10 {
		t.Fatalf("released %d frames before the repair", n)
	}
	groupSend(t, g, 2, 12, 2) // member 1's seq 12 carries the copy of 10
	wantSeqs(t, r.frames, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12)
	f := r.frames[10]
	if !f.chans[1].Present || !f.chans[1].Recovered || string(f.audio[1]) != string(memberAudio(1, 10)) {
		t.Fatalf("seq 10 member 1: %+v audio %x", f.chans[1], f.audio[1])
	}
}

// The pinned any-track rule is untouched by a declaration: a dead
// member is still released at 8, never sooner, and a member trailing
// by up to 7 frames is never concealed.
func TestGroupDeclarationKeepsAnyTrackRule(t *testing.T) {
	// Dead member.
	r := &groupRecorder{}
	g := NewGroupDepacketizer(2, r)
	g.SetRedundancy(0)
	groupSend(t, g, 2, 0, 0)
	for seq := uint64(1); seq <= 8; seq++ {
		g.Member(0).WritePacket(seq, mkm(t, 0, seq, true, 0))
	}
	wantSeqs(t, r.frames, 0)
	g.Member(0).WritePacket(9, mkm(t, 0, 9, true, 0))
	wantSeqs(t, r.frames, 0, 1)

	// Every spread, as TestGroupReleaseRuleAtEverySpread, declared 0.
	const frames = 60
	for d := uint64(0); d <= 12; d++ {
		r := &groupRecorder{}
		g := NewGroupDepacketizer(2, r)
		g.SetRedundancy(0)
		a, b := g.Member(0), g.Member(1)
		for s := uint64(0); s < frames; s++ {
			a.WritePacket(s, mkm(t, 0, s, true, 0))
			if s >= d {
				b.WritePacket(s-d, mkm(t, 1, s-d, true, 0))
			}
		}
		mb := g.MemberStats(1)
		both := 0
		for _, f := range r.frames {
			if f.chans[0].Present && f.chans[1].Present {
				both++
			}
		}
		if d < 8 {
			if mb.Lost != 0 || mb.Late != 0 || both != len(r.frames) || len(r.frames) < frames-int(d)-1 {
				t.Fatalf("d=%d: a healthy lag was penalised: lost %d late %d, %d of %d complete", d, mb.Lost, mb.Late, both, len(r.frames))
			}
			continue
		}
		if mb.Lost == 0 || mb.Late == 0 || both != 0 {
			t.Fatalf("d=%d: the any-track rule did not fire: lost %d late %d, %d complete", d, mb.Lost, mb.Late, both)
		}
	}
}

// A trailing member that also loses a packet: its own evidence still
// resolves the loss, as soon as its own later packet arrives.
func TestGroupOwnTrackEvidenceOnATrailingMember(t *testing.T) {
	r := &groupRecorder{}
	g := NewGroupDepacketizer(2, r)
	g.SetRedundancy(0)
	a, b := g.Member(0), g.Member(1)
	const d = 3 // member 1 runs three frames behind
	for s := uint64(0); s < 30; s++ {
		a.WritePacket(s, mkm(t, 0, s, true, 0))
		if s >= d && s-d != 10 { // and loses its seq 10
			b.WritePacket(s-d, mkm(t, 1, s-d, true, 0))
		}
	}
	mb := g.MemberStats(1)
	if mb.Lost != 1 || mb.Late != 0 {
		t.Fatalf("member 1: %+v", mb)
	}
	if ma := g.MemberStats(0); ma.Lost != 0 || ma.Late != 0 {
		t.Fatalf("member 0 penalised: %+v", ma)
	}
	for _, f := range r.frames {
		if f.seq == 10 {
			if !f.chans[0].Present || f.chans[1].Present {
				t.Fatalf("seq 10: %+v", f.chans)
			}
		} else if !f.chans[0].Present || !f.chans[1].Present {
			t.Fatalf("seq %d incomplete: %+v", f.seq, f.chans)
		}
	}
}
