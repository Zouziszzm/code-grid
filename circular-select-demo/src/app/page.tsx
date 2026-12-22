import CircularSelect from "@/components/circularSelect";

const cities = [
  "New York, USA",
  "Stockholm, Sweden",
  "Berlin, Germany",
  "Oslo, Norway",
  "Copenhagen, Denmark",
  "London, UK",
  "Madrid, Spain",
  "Helsinki, Finland",
  "Shanghai, China",
  "San Francisco, USA",
  "Tokyo, Japan",
  "Sao Paulo, Brazil",
  "Auckland, New Zealand",
  "Sydney, Australia",
  "Paris, France",
  "Rome, Italy",
  "Toronto, Canada",
  "Seoul, South Korea",
  "Moscow, Russia",
];

export default function Home() {
  return (
    <main className="flex min-h-screen flex-row items-center justify-center bg-white p-10 gap-10">
       <div className="w-full max-w-full h-full flex flex-col items-center">
            <CircularSelect 
                items={cities} 
                wheelRadius={700} 
                perspective={1000}
                activeColor="#000000"
                curvePadding={500}
                itemHeight={40}
                snapDuration={0.3}
                focusTightness={4}
                autoScrollSpeed={0}
                indicatorType="line"
            />
       </div>
    </main>
  );
}
