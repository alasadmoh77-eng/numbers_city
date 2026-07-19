import os
import av
import numpy as np

def main():
    input_file = "numbers1_20.mpeg"
    output_dir = os.path.join("assets", "sounds", "numbers")
    os.makedirs(output_dir, exist_ok=True)

    print(f"Opening input file: {input_file}")
    if not os.path.exists(input_file):
        print(f"Error: {input_file} not found in the workspace!")
        return

    # 1. Decode and Resample to 16000Hz mono s16 PCM
    container = av.open(input_file)
    stream = container.streams.audio[0]
    
    resampler = av.AudioResampler(
        format='s16',
        layout='mono',
        rate=16000
    )

    all_samples = []
    print("Decoding audio stream...")
    for frame in container.decode(stream):
        resampled_frames = resampler.resample(frame)
        for rframe in resampled_frames:
            data = rframe.to_ndarray()
            all_samples.append(data.reshape(-1))
            
    container.close()

    if not all_samples:
        print("Error: No audio samples decoded!")
        return

    audio_data = np.concatenate(all_samples)
    print(f"Total audio length: {len(audio_data) / 16000:.2f} seconds")

    # 2. Calculate chunk energies (50ms chunks)
    chunk_size = 800  # 16000 * 0.05
    n_chunks = len(audio_data) // chunk_size
    chunk_energies = []
    for i in range(n_chunks):
        chunk = audio_data[i*chunk_size : (i+1)*chunk_size]
        energy = np.mean(np.abs(chunk))
        chunk_energies.append(energy)
    chunk_energies = np.array(chunk_energies)

    max_energy = np.max(chunk_energies)
    min_energy = np.min(chunk_energies)
    print(f"Energy range: {min_energy:.2f} to {max_energy:.2f}")

    # 3. Define segment finder
    def find_segments(energies, threshold, min_active=6, min_silent=6):
        # min_active: 6 chunks = 300ms
        # min_silent: 6 chunks = 300ms
        active = energies > threshold
        segments = []
        in_segment = False
        seg_start = 0
        silent_count = 0
        
        for i, is_active in enumerate(active):
            if is_active:
                if not in_segment:
                    in_segment = True
                    seg_start = i
                silent_count = 0
            else:
                if in_segment:
                    silent_count += 1
                    if silent_count >= min_silent:
                        seg_end = i - silent_count + 1
                        if (seg_end - seg_start) >= min_active:
                            segments.append((seg_start, seg_end))
                        in_segment = False
        
        if in_segment:
            seg_end = len(active)
            if (seg_end - seg_start) >= min_active:
                segments.append((seg_start, seg_end))
                
        return segments

    # 4. Sweep threshold to find exactly 20 segments
    print("Sweeping silence thresholds to find exactly 20 segments...")
    best_threshold = None
    found_segs = []
    
    # Sweep from 0.5% to 40% of max energy range
    for th_factor in np.linspace(0.005, 0.40, 1000):
        th = min_energy + th_factor * (max_energy - min_energy)
        segs = find_segments(chunk_energies, th)
        if len(segs) == 20:
            best_threshold = th
            found_segs = segs
            print(f"Found exactly 20 segments at threshold factor {th_factor:.4f} (value: {th:.2f})!")
            break

    if not found_segs:
        print("Warning: Could not find exactly 20 segments automatically.")
        # Try to find a threshold that gives the closest count
        best_count = 0
        best_diff = 999
        best_segs = []
        for th_factor in np.linspace(0.005, 0.40, 100):
            th = min_energy + th_factor * (max_energy - min_energy)
            segs = find_segments(chunk_energies, th)
            diff = abs(len(segs) - 20)
            if diff < best_diff:
                best_diff = diff
                best_segs = segs
                best_count = len(segs)
                best_threshold = th
        print(f"Closest count found: {best_count} segments (at threshold: {best_threshold:.2f}).")
        found_segs = best_segs

    # 5. Save segments
    print(f"Processing {len(found_segs)} segments...")
    for idx, (start_chunk, end_chunk) in enumerate(found_segs):
        # Pad slightly at start and end for natural sound (150ms padding = 3 chunks)
        pad = 3
        start_sample = max(0, (start_chunk - pad) * chunk_size)
        end_sample = min(len(audio_data), (end_chunk + pad) * chunk_size)
        
        segment_samples = audio_data[start_sample:end_sample]
        output_file = os.path.join(output_dir, f"{idx + 1}.mp3")
        
        print(f"Saving segment {idx + 1}/{len(found_segs)}: {len(segment_samples)/16000:.2f}s -> {output_file}")
        
        # Save to MP3
        container = av.open(output_file, mode='w', format='mp3')
        stream = container.add_stream('mp3', rate=16000)
        stream.layout = 'mono'
        frame_size = stream.codec_context.frame_size or 1152
        
        from fractions import Fraction
        offset = 0
        while offset < len(segment_samples):
            chunk = segment_samples[offset : offset + frame_size]
            if len(chunk) < frame_size:
                padding = np.zeros(frame_size - len(chunk), dtype=np.int16)
                chunk = np.concatenate([chunk, padding])
                
            frame = av.AudioFrame.from_ndarray(chunk.reshape(1, -1), format='s16', layout='mono')
            frame.sample_rate = 16000
            frame.time_base = Fraction(1, 16000)
            frame.pts = offset
            
            for packet in stream.encode(frame):
                container.mux(packet)
            offset += frame_size
            
        for packet in stream.encode(None):
            container.mux(packet)
            
        container.close()

    print("\n🎉 Audio slicing complete!")
    print(f"Look inside '{output_dir}' directory to verify the files.")

if __name__ == "__main__":
    main()
